# Phase 2 AI Design — Dispute Intelligence Agent

Status: DESIGN ONLY. No implementation code in this doc. Written 2026-12-08
against the actual repo state (not the plan doc's assumed schema — see
Section 1 for the delta). This is the next artifact after
`.agents/plans/phase-2-dispute-intelligence-agent.md`; read that first, this
doc corrects it where it has drifted from committed code and adds the
validation layer it never specified.

---

## 1. Re-confirmed repo state (2026-12-08)

### Schema — already committed, real table names
`src/lib/db/schema.ts` has (NOT the names the plan doc uses — plan says
`credit_report_items` / `dispute_rounds` / `disputes`; actual committed
tables are):

- `creditReports` (`credit_reports`): agencyId, clientId, bureau, source,
  reportDate, notes. One row per bureau pull per client.
- `tradelines` (`tradelines`): belongs to a creditReport. creditorName,
  accountNumber, accountType, accountStatus, balance, highCredit,
  monthlyPayment, opened/closed/reported dates, notes.
- `disputeItems` (`dispute_items`): belongs to client, optionally to a
  creditReport and/or tradeline. bureau, status (enum: identified, drafted,
  sent, responded, verified, removed, escalated, closed), roundNumber,
  reason (free text — analyst/AI-authored), evidenceSummary, notes, dueDate,
  sentAt/respondedAt/resolvedAt.
- `disputeLetters` (`dispute_letters`): belongs to a disputeItem. roundNumber,
  type (enum: initial, follow_up, escalation), status (free text, default
  "draft"), recipientName, letterText, metadata (free-text JSON blob),
  generatedAt/sentAt.

There is **no `dispute_rounds` table and no `disputes` table** — the plan
doc's Task 9-12 code examples reference tables that don't exist in this repo.
Rounds are just an integer column (`roundNumber`) on `disputeItems` and
`disputeLetters`, not a separate entity. **Any implementation must be written
against the real schema above, not copy-pasted from the plan doc's code
blocks.** This is the single most important correction this doc makes to the
existing plan — flagging it now so whoever implements doesn't burn a cycle
discovering it mid-build.

### What `dispute-letters.ts` actually does today
`src/lib/dispute-letters.ts` is a **pure deterministic template function**,
zero AI:
- `generateDisputeLetter(agency, client, item, generatedAt)` picks a "stage"
  (initial/follow_up/escalation) from `item.round` and `item.status`, then
  concatenates fixed boilerplate paragraphs (`stageParagraph`,
  `requestedActionParagraph`, `closingParagraph`) with the item's reason,
  evidence summary, and notes string-interpolated in.
- No ranking, no strategy selection, no FCRA-basis reasoning, no per-client
  uniqueness beyond whatever free text the analyst typed into `reason`/
  `evidenceSummary`/`notes`. Two clients with the same reason text get
  near-identical letters — the FCRA "no boilerplate/mill" risk the PRD and
  plan both call out as a real exposure is **live today**, not hypothetical.
- Called directly, synchronously, by
  `POST /api/clients/[id]/disputes/[disputeId]/letters` — no AI step, no
  review-gate concept in the code (there's a `status: "draft"` field but
  nothing enforces "must be approved before X" — that gate doesn't exist
  yet either).

### Routes confirmed
- `GET/POST /api/clients/[id]/disputes` — list/create `disputeItems`
  (CRUD, Zod-validated via `disputeItemCreateSchema`, agency-scoped).
- `GET/POST .../disputes/[disputeId]/letters` — list letters for an item /
  generate one via the template function above.
- `src/lib/ai/` **does not exist**. No `client.ts`, no `dispute-agent.ts`,
  no `prompts/`. Confirmed via directory search — matches BACKLOG.md.
- No `@anthropic-ai/sdk` in `package.json` yet (plan doc flags this as a new
  dependency to install).

### Net: the gap is exactly what BACKLOG.md says
CRUD and letter *templating* exist. Ranking, strategy selection, and actual
Claude-authored unique letters do not. There is also currently **no output
validation of any kind** on generated letter text — the plan doc's Task 10/11
prompt designs rely entirely on prompt instructions ("never guarantee
removal") with no code-level backstop. That's the gap this design closes.

---

## 2. Design: analysis prompt (rank + strategy)

Keep the plan doc's existing system/user prompt shape (Task 10) — it's sound
— but bind it to the real schema and tighten the contract Claude must return.

### Inputs (from real schema, not plan doc's `CreditReportItem`)
Per client: the `tradelines` rows for their most recent `creditReports`
(joined), plus any existing `disputeItems` for history/round context. No
`creditReportItems` type exists; build the prompt payload from `tradelines`
+ `creditReports` directly.

### System prompt — core commitments (extends plan Task 10)
- Role: credit repair dispute strategist for a licensed agency, bound by
  FCRA.
- Hard rule, stated explicitly and not just implied: **never recommend
  disputing an item because it is accurate and merely unflattering** — only
  disputable on grounds of inaccuracy, incompleteness, unverifiability, or a
  specific statutory basis (FCRA §611(a) reinvestigation, §623 furnisher
  duty, §605 obsolescence, §605B identity theft, FDCPA §809(b) validation).
- Every ranked item MUST carry an explicit `fcraBasis` field naming the
  specific statutory ground — not just a strategy label like "factual". This
  is new vs. the plan doc, which only asked for a `strategy` enum; a strategy
  name ("metro2") is not the same as a citable legal basis, and the letter
  prompt (Section 3) needs the basis, not just the strategy, to cite
  correctly.
- `removalProbability` and `estimatedScoreImpact` must be qualitative
  (high/medium/low; point *ranges*, never a single guaranteed number) —
  this constraint flows straight into the validation layer (Section 4),
  which rejects single hard point promises even if the prompt is obeyed
  imperfectly.
- Output: strict JSON only, one object per `disputeItems` row the model is
  given (keyed by the real `disputeItems.id` or `tradelines.id` UUID, not an
  invented id), plus a `priorityRank` integer and a plain-English `summary`.
- If nothing is disputable, return `{"items": [], "summary": "<why>"}` —
  explicitly prohibit inventing a disputable angle to always produce output.

### Why rank separately from letter generation
Ranking is a structured-JSON task (cheap to validate: schema-check the JSON,
check enums, check basis is in the allowed statutory list). Keep it a
distinct Claude call from letter generation (plain-text, harder to validate
syntactically, needs the language-level validator in Section 4). Don't
collapse them into one call just to save a round trip — doing so couples a
machine-checkable step to a step that needs semantic/regex checking, and
makes partial failure handling (e.g., ranking succeeded, letter-gen JSON
blob was garbage) much messier to retry.

---

## 3. Design: letter-generation prompt (unique, FCRA-cited, no guarantees)

### Inputs
One call per `disputeItems` row being disputed this round: client identity,
bureau, the `fcraBasis` + `reason` from the analysis step (not re-derived —
pass it through so the letter can't silently diverge from the approved
basis), the linked `tradeline` fields, `roundNumber`/prior letters for that
item (for escalation tone), and a per-call uniqueness seed (client id + item
id + timestamp) injected into the prompt so Claude has concrete per-client
material to vary on, rather than relying on "be creative" alone.

### System prompt — extends plan Task 11 with explicit prohibitions
In addition to the plan's existing structure/tone guidance (bureau address
block, FCRA section citations, strategy-specific tone), add an explicit
**prohibited language list** the model is told, in the system prompt itself,
it must never produce, mirroring the validator in Section 4 so the two layers
reinforce each other rather than the validator being the only line of
defense:

- No outcome guarantees: "will be removed", "guaranteed", "we promise",
  "you will see your score increase", "100% deletion".
- No specific point-count promises: "+40 points", "boost your score by X
  points" — qualitative language only, and only in internal
  analysis/strategy fields, never in bureau-facing letter text at all (the
  bureau doesn't care about the client's score; a letter claiming a score
  outcome is also just off-topic for a dispute letter and a tell that
  something's wrong).
- No legal-advice framing ("you are entitled to...", phrased as the agency
  giving the *client* legal advice rather than exercising the client's FCRA
  dispute rights on their behalf) — letters address the bureau, not advise
  the client.
- No fabricated specifics: model must not invent an account number, date, or
  dollar figure not present in the supplied tradeline data. (This is checked
  by the validator comparing numeric/account-number tokens in the letter
  against the source record, not just a prompt instruction.)
- Every letter must include the specific `fcraBasis` citation passed in —
  not a generic "under the FCRA" — and must not cite a statute not in the
  allow-list from Section 2.

### Output
Plain text (plan doc's existing choice — fine, letters are documents, not
data), but the agent wrapper must also capture the **model's raw strategy
rationale** separately from the letter text it returns (two distinct fields
in the function's return value, not just the letter) — this directly feeds
open question 6 below: today's dispute-letters.ts has no concept of "here's
why" at all, Claude will produce one, and the system needs to decide what
happens to it.

---

## 4. Design: output validation layer (new — not in the existing plan doc)

This is the gap neither the plan doc nor the current codebase addresses:
nothing today stops a generated letter from reaching an agency reviewer with
prohibited language in it. Propose a dedicated module,
`src/lib/ai/dispute-letter-validator.ts`, called synchronously right after
every Claude letter-generation response and before the row is inserted into
`disputeLetters`.

### Contract
`validateDisputeLetter(letterText: string, context: { tradeline, fcraBasis, allowedCitations }): ValidationResult`

```
ValidationResult = {
  verdict: "pass" | "flag" | "reject",
  violations: Array<{
    rule: string,          // e.g. "outcome_guarantee"
    severity: "reject" | "flag",
    matchedText: string,   // the exact substring that tripped the rule
  }>,
}
```

- `reject` severity: letter is NOT persisted as `status: "draft"` at all (or
  is persisted with `status: "rejected_by_validator"` for audit purposes —
  see note below — but never surfaced to agency review as ready). The
  generation call auto-retries once with the violation fed back to Claude
  ("your previous draft said X, which is prohibited — regenerate without
  it"); if the retry also fails validation, it is stored with
  `status: "needs_manual_draft"` and the analyst is told the AI couldn't
  produce a compliant letter for this item — never silently drop it, and
  never silently relax the check to force a pass.
- `flag` severity: letter IS persisted as `status: "draft"` (goes to agency
  review as today) but carries a `validationFlags` array in the `metadata`
  JSON blob so the review UI can highlight the specific flagged sentence.
  Flags are for borderline cases a human should glance at, not hard blocks.

### Rule categories (reject-severity)
1. **Outcome guarantees** — regex/phrase list: "guarantee(d)?", "will be
   (removed|deleted)", "promise", "we assure", "100%", "certain to", "sure
   to result in". These map directly to CROA §404 and FTC guidance against
   promising specific results — this is the single highest-risk category
   and should hard-reject, no flag tier.
2. **Specific point-count promises** — regex for a number immediately
   adjacent to "point(s)" or "score" ("+40 points", "raise your score by
   50"). Hard reject; qualitative language ("may improve your credit
   profile") is fine and shouldn't trip this.
3. **Fabricated specifics** — any dollar amount, date, or account-number-like
   token in the letter that does not appear in the source `tradeline` record
   supplied to the prompt. This is a factual-integrity check, not a tone
   check — numbers must trace back to data, full stop.
4. **Missing/invalid citation** — the letter must contain the `fcraBasis`
   citation it was asked to use, and must not cite a statute section outside
   the allow-list (prevents the model hallucinating "under Section 619" or
   similar wrong-but-confident citations).

### Rule categories (flag-severity)
5. **Client-facing legal-advice phrasing** ("you are entitled to", "you
   should sue") — often legitimate in context but worth a reviewer's eyes
   since it blurs into unauthorized-practice-of-law territory depending on
   exact wording.
6. **Near-duplicate detection** — compare the new letter's body (post
   boilerplate-stripping) against the agency's last N generated letters via
   a cheap similarity measure (e.g. shingled Jaccard or embedding cosine);
   flag, don't reject, above a threshold. This operationalizes the plan
   doc's Risk #3 ("letter uniqueness enforcement") which it left as a
   "future phase" item — doing it as a flag now is cheap and closes a real
   FCRA mill-letter exposure instead of deferring it indefinitely.

### Why reject/flag split instead of one hard gate
A single hard gate either lets dangerous language through if it's tuned
loose, or forces a lot of harmless phrasing through manual rework if tuned
tight. Splitting by severity means CROA/FCRA-critical categories (1-4) never
reach a human with the dangerous text still in it, while softer judgment
calls (5-6) are surfaced for the human review step the system already
requires for every letter — the validator augments agency review, it doesn't
try to replace it.

### Audit trail requirement
Every validator run (pass, flag, or reject — including rejected drafts that
never reach the UI) is persisted, not just the final accepted letter. Add a
lightweight event log (either a new `disputeLetterValidations` table, or for
a first pass, write the raw violations list into the `disputeLetters.metadata`
JSON blob even on reject rows that stay in the DB with
`status: "rejected_by_validator"`). Compliance audit trail is a named PRD
requirement (Phase 8) and "the AI tried to generate a guarantee and we
caught it" is exactly the kind of record that should be inspectable later,
not discarded on reject.

---

## 5. DECIDED 2026-12-08 (Jordan): Option (c) — full transparency

**BACKLOG.md open question 6 is resolved.** The agency reviewer sees the AI's
full reasoning, not just the final letter + an approve button:

- The analysis step's (Section 2) `fcraBasis`, `removalProbability`,
  `estimatedScoreImpact`, and per-item rationale are shown in full on the
  dispute-item review UI, not hidden or summarized away.
- The letter step's (Section 3) separate "strategy rationale" field is shown
  alongside the letter text, not kept internal.
- The validator's (Section 4) violations/flags record is shown too, including
  on auto-retried or rejected drafts — the reviewer sees "the AI tried X and
  the validator caught it," not just the clean final output.

### Implementation implications of this choice
- The dispute-item review UI needs a reasoning panel, not just a letter
  preview + approve button — scope this into the Phase 2 UI work, not as a
  follow-on.
- The audit-trail requirement from Section 4 (persist every validator run,
  including rejects) is now also a **UI** requirement, not just a DB-logging
  one — rejected/flagged attempts must be queryable and displayable per
  dispute item, not just written to a blob nobody reads.
- No additional hiding/redaction logic needed before Phase 2 ships — this was
  the one design choice blocking implementation start. `src/lib/ai/` work can
  begin.
