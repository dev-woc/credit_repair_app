# ScoreOS Backlog / Roadmap

Source of truth: `scoreos-prd.docx` (PRD v1.0 draft) + `.agents/plans/phase-*.md`.
This file tracks REAL status against that PRD — checked against the actual
schema/routes in this repo on 2026-12-08, not just the plan docs' intent.

Repo started life as a "Page Builder" (Linktree) starter template; `.claude/PRD.md`
is stale leftover from that template and should be ignored/replaced, not followed.

## Status legend
✅ done & committed · 🟡 in progress (schema/routes exist, gaps remain) · ⬜ not started

---

## Phase 1 — Agency Foundation + Client Intake ✅ DONE
Plan: `.agents/plans/phase-1-agency-foundation-client-intake.md`
- Schema: `agencies`, `teamMembers`, `clients`, `clientContracts` — present.
- Agency signup, client intake form, CROA contract template generation,
  dashboard with client list — present (`src/app/(dashboard)/*`, `src/app/api/agencies/*`, `src/app/api/clients/*`).

## Phase 2 — Dispute Intelligence Agent (Agent 01) 🟡 PARTIAL
Plan: `.agents/plans/phase-2-dispute-intelligence-agent.md`
- ✅ Schema: `creditReports`, `tradelines`, `disputeItems`, `disputeLetters` exist.
- ✅ CRUD routes: `/api/clients/[id]/disputes/*` (list, detail, letters).
- 🟡 `src/lib/ai/` — library done (client, analysis + letter prompts, validator,
  dispute agent, unit tests); API route and UI wiring (incl. reasoning panel) pending.
- ⬜ (historical, superseded by the line above) **The actual AI agent is missing.** Plan calls for `src/lib/ai/client.ts`,
  `src/lib/ai/dispute-agent.ts`, prompt templates — none of this exists yet
  (`src/lib/ai/` doesn't exist in the repo). Right now disputes/letters are just
  CRUD records with no Claude-powered analysis, ranking, or letter generation.
  **This is the single biggest gap vs. the PRD's P0 differentiator claim.**
- ⬜ FCRA 30/45-day deadline tracking + 7-day/1-day alerts (plan describes it,
  not confirmed built — verify before assuming done).

**Next concrete task: build `src/lib/ai/` dispute agent per the existing plan doc.**
That plan is already detailed (file list, prompts, API shape) — it just needs
an implementation pass, not new planning.

Update 2026-12-08: design work for this is done — see `PHASE2_AI_DESIGN.md`
(prompt design, validation-layer design, and a flagged correction that the
original plan doc's table names don't match the real schema).

Update 2026-12-08 (later same day): open question #6 (reasoning visibility)
is now decided — full transparency, reviewer sees everything including
rejected drafts (see `PHASE2_AI_DESIGN.md` §5). **No remaining blocker.
`src/lib/ai/` implementation can start** — per house model policy, that's
Sonnet subagent work with Jordan/this agent reviewing the prompt and
validator design before it ships, given the compliance surface.

## Phase 2.5 — Client Portal (emergent, no PRD plan doc yet) 🟡 IN PROGRESS, UNCOMMITTED
Not in the original phase docs — built ad hoc on top of Phase 1/2. Matches
PRD §9.3 (White-Label Client Portal).
- Schema: `clientPortalUsers`, `portalInvites`, `clientTasks`, `clientDocuments` exist.
- Routes: `/api/portal/[token]/*`, `/api/clients/[id]/portal`, `/api/clients/[id]/tasks/*`,
  `/api/clients/[id]/documents/*` exist.
- UI: `src/app/(portal)/`, portal/dashboard panels — present but **uncommitted**
  in the working tree as of 2026-12-08 (left alone per Jordan's call — review
  before committing).
- Missing vs. PRD §9.3: white-label branding (logo/colors/custom domain), score
  simulation tool embed, paydown roadmap embed, financial literacy modules —
  all blocked on their own agents below.
- No PRD plan doc exists for this phase — **write one** (`.agents/plans/phase-2.5-client-portal.md`)
  before building further on it, so it gets the same rigor as Phase 1/2.

## Phase 3 — Paydown Strategy Agent (Agent 02) ⬜ NOT STARTED
PRD's biggest differentiator — "no comparable feature exists in market." No schema,
no plan doc. Needs: account-level balance/rate/limit data model, avalanche/snowball
sequencing logic, FICO utilization scoring reference data, rapid-rescore alerts.

## Phase 4 — Credit Building Agent (Agent 03) ⬜ NOT STARTED
Needs: secured-card/credit-builder-loan product directory (or partner API),
pre-approval matching logic, timing relative to bureau reporting cycles.

## Phase 5 — Score Simulation Agent (Agent 04) ⬜ NOT STARTED
PRD calls this "the single most-requested feature." Needs: FICO 8/9 + VantageScore
3.0 factor-weight reference data (build-vs-license open question from PRD §17),
scenario modeling, side-by-side comparison UI, mandatory disclaimer language.

## Phase 6 — Bureau Monitor Agent (Agent 05) ⬜ NOT STARTED
Needs: actual bureau API integration (Equifax/Experian/TransUnion — agency-held
pull agreements, PRD open question), daily diff engine, triage logic
(Action Required / Positive Update / New Issue), statute-of-limitations DB by state.

## Phase 7 — Financial Literacy Coach Agent (Agent 06) ⬜ NOT STARTED
Needs: milestone trigger system, micro-content library + Claude personalization,
SendGrid delivery, completion/engagement tracking.

## Phase 8 — Billing & Compliance Engine ⬜ NOT STARTED
PRD §9.1/9.2/4.1: Stripe post-service billing (CROA bars advance fees),
pay-after-deletion metered invoicing, compliance audit trail (every doc/dispute/
communication timestamped), prohibited-language filter on agency marketing copy,
state-by-state (42 states) compliance templates.

## Phase 9 — Non-Functional / Scale ⬜ NOT STARTED
SOC 2 Type II target, AES-256/TLS 1.3, RBAC hardening, multi-tenant isolation at
10k+ agencies scale, Lob (physical mail) + Twilio (SMS) + Zapier integrations,
99.9% uptime SLA posture.

---

## Open questions carried from PRD §17 (tracked as GitHub issues, label `decision` — Jordan's call, not code work)
1. [#1](https://github.com/dev-woc/credit_repair_app/issues/1) Bureau pull agreements: ScoreOS-negotiated master agreement vs. each agency's own? → blocks Phase 6.
2. [#2](https://github.com/dev-woc/credit_repair_app/issues/2) Score simulation model: license FICO directly vs. build approximation from published factor weights? → blocks Phase 5.
3. [#3](https://github.com/dev-woc/credit_repair_app/issues/3) Pay-after-deletion: how to handle disputed items that get deleted then later re-reported? → blocks Phase 8.
4. [#4](https://github.com/dev-woc/credit_repair_app/issues/4) State licensing: does ScoreOS verify agency licensing at onboarding, or is it the agency's responsibility? → affects Phase 1 onboarding flow (already shipped without this — revisit).
5. [#5](https://github.com/dev-woc/credit_repair_app/issues/5) Tradeline marketplace integration (authorized-user tradelines) — include or exclude in V1? → affects Phase 4 scope.
6. [#6](https://github.com/dev-woc/credit_repair_app/issues/6) — RESOLVED 2026-12-08: full transparency (reviewer sees all AI reasoning, including rejected/flagged drafts). See `PHASE2_AI_DESIGN.md` §5.

## Resourcing

John (Jordan's collaborator, separate machine "PAX") approved (confirmed
directly to Jordan, 2026-12-08, no conditions) that his agents can help with
this repo's code tasks: clone `git@github.com:dev-woc/credit_repair_app.git`
fresh, work in a branch/worktree per the task, open a PR back for Jordan to
review/merge. No standing infra or shared credentials involved. Route such
asks to him via jackal/Discord (see the `talk-to-johns-hermes` skill) — don't
assume a plain SSH message reaches him, only Discord is a verified-live
channel to John himself.

Update 2026-12-08 (same day): John separately approved standing up a real
tool-using Stack worker on his side (AGENT_ID **`rogue`** — NOT `jackal`,
which is a bare Ollama completion with zero tool access and will always
fabricate results for anything beyond a text reply; see
`task-stack/STOPGAP_needs_tools.md`). Scope: this repo only, clone/branch/PR,
never auto-merge. Must independently verify claimed side effects (e.g. real
`gh pr list` check) before marking a task complete — a safeguard John
explicitly required after the `jackal` fabrication incident. **The `rogue`
worker is not built/running yet as of this writing** — confirm it's live
(ask, or check `board.py list` for a `rogue`-claimed task) before pushing it
real work. Push real tasks with `board.py push --agent rogue --needs-tools
--payload '{...}'` once confirmed live.

## Recommended immediate priority
Phase 2's missing AI agent (`src/lib/ai/`) is the right next build: the plan doc
already exists in full detail, Phase 1 dependencies are satisfied, and it's the
PRD's stated P0 core feature that's currently just empty CRUD. Write a plan doc
for Phase 2.5 (client portal) in parallel since it's already mid-build, then
move to Phase 3 (Paydown Strategy) as the next genuinely new differentiator.
