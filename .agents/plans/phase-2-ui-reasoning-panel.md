# Phase 2 (addendum) — UI Reasoning Panel + Audit Trail Plan

Status: PLANNING ONLY, no implementation code. Written 2026-12-08 by Manajah
(main) directly, after a cross-machine delegation attempt to `jackal` on
John's machine returned a fabricated "done" result with an invented PR link
and zero actual git operations (confirmed via `gh pr list` / `gh api
.../branches` — no branch, no PR exist). See the `talk-to-johns-hermes` skill
for the lesson recorded there: `jackal` has no real tool access, treat any
result it returns claiming a file/git action as unverified until checked.

This addendum exists because Jordan's full-transparency decision on open
question #6 (`PHASE2_AI_DESIGN.md` §5) created UI + schema requirements that
were never planned anywhere — not in the original
`.agents/plans/phase-2-dispute-intelligence-agent.md`, not in
`PHASE2_AI_DESIGN.md` itself (which only flagged that a UI would be needed).

---

## 1. What already exists (don't rebuild it)

`src/components/clients/dispute-workspace.tsx` is a real, already-built
(uncommitted) tabbed Card/Tabs component using shadcn/ui (`Card`, `Tabs`,
`Badge`, `Separator`) with local `Bureau`/`DisputeStatus` union types and
props for `tradelines`, `disputes`, `documents`, `letters`. It does NOT yet
have any concept of AI reasoning, validator flags, or rejected drafts — it
was built before the AI agent existed. This plan extends it rather than
creating a parallel component.

`src/components/dashboard/dispute-summary-panel.tsx` exists too (agency-wide
dispute overview) — check it for the summary-level pattern if reasoning data
needs to roll up to the agency dashboard later; out of scope for this pass.

## 2. Component breakdown (extends `dispute-workspace.tsx`)

- **`dispute-reasoning-panel.tsx`** (new, `src/components/clients/`) — the
  core new component. Renders per-`disputeItem`:
  - `fcraBasis` (statutory citation, styled like a `Badge`, not buried in
    prose),
  - `removalProbability` + `estimatedScoreImpact` (qualitative tier, not a
    number — render as a labeled badge tier: High/Medium/Low, never a point
    figure, matching the no-guarantee rule from `PHASE2_AI_DESIGN.md` §2),
  - the model's plain-English `summary`/rationale text for that item,
  - a `ValidationHistory` sub-list (see below) showing every letter-gen
    attempt for this item, not just the one that passed.
  Add as a new `TabsTrigger`/`TabsContent` pane inside the existing
  `dispute-workspace.tsx` Tabs (alongside whatever tabs it already has —
  read the full file before wiring in, only the first 80 lines were
  reviewed for this plan) rather than a separate page/route.

- **`dispute-validation-history.tsx`** (new, `src/components/clients/`) —
  renders the per-letter-attempt validator record: verdict
  (`pass`/`flag`/`reject`), the specific `violations` array (rule +
  matchedText), and timestamps. Rejected/retried attempts shown with a
  distinct visual treatment (e.g. muted/struck-through card) so a reviewer
  can see "the AI tried X, got rejected, here's the clean version" as a
  sequence, not a single final card. Used inside
  `dispute-reasoning-panel.tsx`, not standalone.

- **`dispute-strategy-badge.tsx`** (new, small, `src/components/clients/`) —
  shared small badge component for `fcraBasis` + probability-tier display,
  reused between the reasoning panel and (later) the dashboard summary if
  that rollup happens. Factored out now rather than inlined, since the no-
  guarantee / qualitative-only display rule needs to be enforced in exactly
  one place, not copy-pasted.

No new top-level page/route needed — this is additive UI inside the existing
client detail view, following the existing `dispute-workspace.tsx` pattern
rather than introducing a new URL structure.

## 3. Audit-trail schema decision

**Recommendation: new `disputeLetterValidations` table, not
`disputeLetters.metadata` JSON.**

Reasoning, weighed against the two options `PHASE2_AI_DESIGN.md` §4 left
open:

- The UI requirement (full transparency, §5) means this data must be
  **queried and rendered per dispute item**, including for `reject`-tier
  attempts that never produce a persisted `disputeLetters` row at all (per
  §4's rule: rejected drafts that fail retry get `status:
  "needs_manual_draft"` — there may be zero or one `disputeLetters` row but
  *multiple* validation attempts behind it). A JSON blob on `disputeLetters`
  has nowhere to live when there's no corresponding letter row yet — a
  separate table is the only way to represent "3 attempts happened, 2 were
  rejected, 1 passed" cleanly.
- A free-text `metadata` JSON blob is already present on `disputeLetters`
  (line ~369, `text("metadata")`) and is fine for small supplementary
  letter-level notes, but using it for a growing, filterable,
  per-attempt audit log is the wrong tool — can't index into it, can't query
  "all reject-tier violations this month across all clients" without a full
  table scan + JSON parse, which matters once this is a compliance artifact
  (Phase 8 names audit trail as a named requirement).

### Schema sketch (follows existing schema.ts conventions — do not
implement verbatim without reading the real file's enum/index patterns
first, this is a sketch, not copy-paste code)

```
disputeLetterValidations (table)
  id: uuid, primary key, defaultRandom
  agencyId: uuid, references agencies, cascade        -- matches existing agency-scoping convention
  clientId: uuid, references clients, cascade
  disputeItemId: uuid, references disputeItems, cascade
  disputeLetterId: uuid, references disputeLetters, SET NULL  -- nullable: reject-tier attempts may have no letter row
  attemptNumber: integer, default 1                    -- 1st try, retry, etc.
  verdict: enum("pass", "flag", "reject")               -- mirrors ValidationResult.verdict from PHASE2_AI_DESIGN.md §4
  violations: text, default ""                          -- JSON-encoded array of {rule, severity, matchedText}, same shallow-JSON-in-text convention disputeLetters.metadata already uses
  letterTextSnapshot: text, default ""                   -- the actual generated text for this attempt, even if rejected -- this IS the "AI tried to guarantee X" record PHASE2_AI_DESIGN.md §4 calls for
  createdAt: timestamp, defaultNow, notNull
```

Index on `(disputeItemId, attemptNumber)` for the common "show me the full
attempt history for this item" query the UI needs.

## 4. New API surface

- `GET /api/clients/[id]/disputes/[disputeId]/validations` — list all
  `disputeLetterValidations` rows for a dispute item, ordered by
  `attemptNumber`. Powers `dispute-validation-history.tsx`.
- Extend the existing `GET .../disputes/[disputeId]` response (not a new
  route) to include the analysis-step fields (`fcraBasis`,
  `removalProbability`, `estimatedScoreImpact`, `summary`) once the AI
  agent populates them — these need a home on `disputeItems` itself (new
  columns) or a sibling `disputeItemAnalyses` table; **not decided here**,
  flagging it as a sibling open item for whoever implements the backend
  agent (Section 2 of `PHASE2_AI_DESIGN.md`), since it's backend schema, not
  UI/audit-trail scope.
- No new route needed for the reasoning panel's per-letter rationale field
  (Section 3 of `PHASE2_AI_DESIGN.md`) — that rides along on the existing
  `.../letters` route response once the backend adds the field.

## 5. Explicitly out of scope for this addendum

- The backend AI agent itself (`src/lib/ai/`) — unchanged, see
  `PHASE2_AI_DESIGN.md`.
- Agency-dashboard-level rollup of reasoning/validation data (e.g. "agency
  had 4 rejected letters this month") — natural Phase 8 compliance-reporting
  territory, not this pass.
- Where `fcraBasis`/`removalProbability`/`summary` actually get stored on
  the backend (new columns vs. new table) — flagged above as the
  implementer's call, not resolved here, since it's backend schema design,
  not the UI/audit-trail scope this addendum covers.
