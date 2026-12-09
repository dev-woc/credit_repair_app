# Feature: Phase 3 — Paydown Strategy Agent

> **Source note:** `BACKLOG.md` and `scoreos-prd.docx` were **not accessible** when this plan was written. They are not in the GitHub repo and only exist on Jordan's local machine. This plan is based on (1) the repo's current conventions (`src/lib/db/schema.ts`, the existing API routes under `src/app/api/clients/**`, and `.agents/plans/phase-1-profile-editor-live-preview.md`) and (2) general, non-proprietary knowledge of debt-payoff strategy (avalanche and snowball) and of how revolving utilization affects FICO-style scores. **Jordan: please check this against the actual backlog doc** before anyone builds from it, especially the phase numbering, scope boundaries and naming.
>
> Also note: `.claude/PRD.md` and `README.md` still describe the original Link-in-Bio template. The ScoreOS domain model in `schema.ts` (agencies → clients → credit reports → tradelines → disputes) is treated as the source of truth here.

The following plan should be complete, but it's important that you validate documentation and codebase patterns and task sanity before you start implementing.

Pay special attention to naming of existing utils, types, and models. Import from the right files etc.

---

## Feature Description

Add a **Paydown Strategy Agent** to each client workspace. An agency analyst records (or imports from tradelines) a client's revolving and installment debts: balance, APR, credit limit, minimum payment and statement closing day. The analyst also enters a monthly payoff budget. The system then:

1. Builds a month-by-month payoff schedule using either the **avalanche** method (highest APR first) or the **snowball** method (smallest balance first), and shows the two side by side: total interest, months to debt-free, and payoff order.
2. Estimates the **score impact of the utilization changes** in that schedule through a swappable `ScoreImpactEstimator` interface. The first implementation is a transparent, band-based approximation. A licensed FICO data source can replace it later without changing callers.
3. Raises **rapid-rescore trigger alerts** when an account, or the client's overall utilization, is about to cross a meaningful utilization threshold. The analyst can then tell the client exactly how much to pay, and by which statement date, to report a lower band.

## User Stories

**US-P3-1:** As an analyst, I want to record each client's account balances, APRs, limits and minimums, so the agency has one place to track their debt picture.

**US-P3-2:** As an analyst, I want to compare avalanche and snowball payoff plans for a given monthly budget, so I can recommend the better plan for the client's goals (lowest cost vs. quick wins).

**US-P3-3:** As an analyst, I want an estimated score impact for each step of the plan, clearly labeled as an estimate, so I can set realistic expectations without promising a result.

**US-P3-4:** As an analyst, I want an alert when a client is close to a utilization threshold before their statement closes, so a targeted payment, and a lender-initiated rapid rescore if needed, can capture the score gain in time (for example, before a mortgage pull).

## Problem Statement

ScoreOS currently covers the **dispute** side of credit repair (reports, tradelines, dispute items, letters). It has no model for the **amounts owed** side: revolving utilization, which is one of the biggest and fastest-moving score factors. `tradelines.balance` and `tradelines.highCredit` are stored as free text taken from a bureau report. That data is a snapshot, has no APR, and isn't suitable for forward simulation.

## Solution Statement

- Add a small, agency-scoped data model for **debt accounts** (the current working state), **balance snapshots** (history) and **paydown plans** (saved simulation inputs and outputs), plus **utilization alerts**.
- Add a pure, deterministic `src/lib/paydown/` module: a strategy engine (avalanche, snowball, and a clean hook for later strategies), a utilization calculator and a score-impact estimator interface with one approximation implementation.
- Expose all of it through agency-scoped API routes under `/api/clients/[id]/paydown/**`, following the existing `getUser → getAgency → getClient` guard pattern in `src/app/api/clients/[id]/disputes/route.ts`.
- Add a "Paydown" tab to the client workspace. UI detail is deliberately thin in this plan and should be reconciled with the backlog doc.

## Feature Metadata

**Feature Type**: New Capability
**Estimated Complexity**: Medium–High (the math is simple; most of the risk is in correctness, edge cases and compliance wording)
**Primary Systems Affected**: DB schema + migration, `src/lib/paydown/*` (new), API routes, client workspace UI
**Dependencies**: No new runtime dependencies. Uses Drizzle, Zod, Vitest and Recharts (already in the stack per PRD §8; confirm it's installed before charting)

---

## CONTEXT REFERENCES

### Codebase Files — READ BEFORE IMPLEMENTING

- `src/lib/db/schema.ts`: table conventions (uuid PK `defaultRandom()`, `agencyId` + `clientId` FKs with `onDelete: "cascade"`, `createdAt`/`updatedAt` timestamptz, `idx_<table>_<col>` indexes, `pgEnum` for closed sets, `relations()` blocks at the bottom).
- `src/app/api/clients/[id]/disputes/route.ts`: canonical guarded route (rate limit → `getAuth().getSession()` → agency by `ownerId` → client by `(id, agencyId)`).
- `src/lib/validations.ts`: `as const` tuples + `z.enum(...)` + `*Schema` naming.
- `src/types/index.ts`: `InferSelectModel` type exports.
- `src/lib/dispute-letters.ts`: example of a pure domain module with its own types and unit tests (`src/lib/__tests__/dispute-letters.test.ts`). Mirror this for `src/lib/paydown/`.
- `drizzle/0002_dispute_workflow.sql`: most recent migration. The new one will be `0003_paydown_strategy.sql` (generated via `npm run db:generate`).

### New Files to Create

**Domain logic (pure, no DB access, fully unit-tested):**
- `src/lib/paydown/types.ts`: `DebtAccountInput`, `PaydownStrategy`, `PaydownSchedule`, `MonthRow`, etc.
- `src/lib/paydown/money.ts`: integer-cents helpers, APR basis points → monthly rate, rounding rules
- `src/lib/paydown/strategy.ts`: `simulatePaydown(accounts, budget, strategy, options)`
- `src/lib/paydown/utilization.ts`: per-account and aggregate utilization, band lookup
- `src/lib/paydown/score-impact/types.ts`: `ScoreImpactEstimator` interface
- `src/lib/paydown/score-impact/band-approximation.ts`: default implementation
- `src/lib/paydown/score-impact/index.ts`: registry / factory (`getScoreImpactEstimator(id)`)
- `src/lib/paydown/alerts.ts`: `evaluateUtilizationAlerts(accounts, now, config)`

**Tests:**
- `src/lib/__tests__/paydown-strategy.test.ts`
- `src/lib/__tests__/paydown-utilization.test.ts`
- `src/lib/__tests__/paydown-score-impact.test.ts`
- `src/lib/__tests__/paydown-alerts.test.ts`

**API routes:**
- `src/app/api/clients/[id]/paydown/accounts/route.ts`: GET list / POST create
- `src/app/api/clients/[id]/paydown/accounts/[accountId]/route.ts`: PATCH / DELETE (PATCH writes a balance snapshot)
- `src/app/api/clients/[id]/paydown/accounts/import/route.ts`: POST seed from tradelines
- `src/app/api/clients/[id]/paydown/simulate/route.ts`: POST, stateless simulation (both strategies)
- `src/app/api/clients/[id]/paydown/plans/route.ts`: GET / POST save a plan
- `src/app/api/clients/[id]/paydown/alerts/route.ts`: GET open alerts / PATCH acknowledge/dismiss

**UI (sketch only; confirm against backlog):**
- `src/components/clients/paydown-workspace.tsx`
- `src/components/clients/paydown-account-table.tsx`
- `src/components/clients/paydown-strategy-compare.tsx`
- `src/components/clients/utilization-alert-list.tsx`

### Files to Update

- `src/lib/db/schema.ts`: new enums, tables and relations (below)
- `src/lib/validations.ts`: new tuples and Zod schemas
- `src/types/index.ts`: new inferred types
- `src/app/(dashboard)/clients/[id]/page.tsx`: mount the Paydown tab
- `src/components/dashboard/dispute-summary-panel.tsx` (optional): open-alert count

---

## (a) DATA MODEL SKETCH

### Conventions and one deliberate deviation

All new tables follow `schema.ts`: `uuid("id").defaultRandom().primaryKey()`, non-null `agencyId` and `clientId` FKs with `onDelete: "cascade"`, timestamptz `createdAt`/`updatedAt`, explicit `idx_*` indexes, and `pgEnum` for closed sets.

**Deviation:** `tradelines` stores money as `text`. That works for transcribing a report but not for arithmetic. The new tables store **money as integer cents** (`integer`, which tops out around $21.4M per value and is plenty for consumer accounts; switch to `bigint({ mode: "number" })` if commercial debts are in scope) and **APR as integer basis points** (`2499` = 24.99%). This avoids float drift in the simulation and keeps comparisons exact. Do **not** migrate `tradelines` in this phase. The import route parses its text fields once.

### Enums

```ts
export const debtAccountTypeEnum = pgEnum("debt_account_type", [
	"revolving",      // credit cards, open-ended lines; counts toward utilization
	"installment",    // auto, personal, student; no utilization, but in payoff plan
	"heloc",          // revolving, but FICO treats it differently; excluded from utilization by default
	"collection",     // optional; payoff only, no APR typically
	"other",
]);

export const paydownStrategyEnum = pgEnum("paydown_strategy", [
	"avalanche",
	"snowball",
	// reserved for later: "utilization_first", "custom"
]);

export const utilizationAlertTypeEnum = pgEnum("utilization_alert_type", [
	"account_near_threshold",    // single card is within X of dropping to a lower band
	"aggregate_near_threshold",  // overall revolving utilization within X of a lower band
	"account_over_limit",        // balance > limit
	"statement_close_window",    // a pending threshold drop with a close date inside N days
]);

export const utilizationAlertStatusEnum = pgEnum("utilization_alert_status", [
	"open",
	"acknowledged",
	"resolved",   // condition no longer true (auto)
	"dismissed",  // analyst dismissed
]);
```

### `debt_accounts`: current working state per client account

```ts
export const debtAccounts = pgTable(
	"debt_accounts",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
		clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
		// Optional provenance link; keep the account if the report is deleted.
		tradelineId: uuid("tradeline_id").references(() => tradelines.id, { onDelete: "set null" }),
		bureau: bureauEnum("bureau"),                          // nullable: may be client-reported
		creditorName: text("creditor_name").notNull(),
		accountNumberLast4: text("account_number_last4").notNull().default(""),  // never store full PAN
		accountType: debtAccountTypeEnum("account_type").notNull().default("revolving"),
		balanceCents: integer("balance_cents").notNull().default(0),
		creditLimitCents: integer("credit_limit_cents"),       // null for installment / unknown
		aprBps: integer("apr_bps").notNull().default(0),       // 2499 = 24.99%
		minimumPaymentCents: integer("minimum_payment_cents").notNull().default(0),
		// Optional min-payment formula when the stated minimum isn't known:
		minPaymentPercentBps: integer("min_payment_percent_bps"), // e.g. 100 = 1% of balance (+ interest)
		minPaymentFloorCents: integer("min_payment_floor_cents"), // e.g. 2500 = $25
		statementCloseDay: integer("statement_close_day"),     // 1–31; clamp to month length
		promoAprBps: integer("promo_apr_bps"),                 // e.g. 0% balance-transfer promo
		promoAprEndsAt: timestamp("promo_apr_ends_at", { withTimezone: true }),
		includeInPlan: boolean("include_in_plan").notNull().default(true),  // needs `boolean` import
		isClosed: boolean("is_closed").notNull().default(false),
		balanceAsOf: timestamp("balance_as_of", { withTimezone: true }).defaultNow().notNull(),
		notes: text("notes").notNull().default(""),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("idx_debt_accounts_agency_id").on(table.agencyId),
		index("idx_debt_accounts_client_id").on(table.clientId),
		index("idx_debt_accounts_tradeline_id").on(table.tradelineId),
		index("idx_debt_accounts_account_type").on(table.accountType),
	],
);
```

> Note: `schema.ts` doesn't import `boolean` from `drizzle-orm/pg-core` yet. Add it (and `jsonb` if you adopt it for `paydown_plans`, see below).

**Derived, not stored:** utilization = `balanceCents / creditLimitCents`, computed in `src/lib/paydown/utilization.ts`. Storing it would let it go stale.

**Aggregate utilization rules (default; make configurable):**
- Include `accountType = "revolving"` with `creditLimitCents > 0` and `isClosed = false`.
- Closed cards with a balance: include the balance; including the limit is model-dependent. Default is to include both and flag it as an estimator assumption.
- Exclude HELOCs by default. Many FICO versions treat them separately.
- Cards with no limit reported (some charge cards): exclude from the denominator and flag them. Some models fall back to high balance; that's an estimator concern.

### `debt_account_balance_snapshots`: append-only history

Written whenever balance/limit changes (PATCH, import or manual "update balances"). Used for trend charts, for "did the payment post before close?" checks, and as the alert engine's input history.

```ts
export const debtAccountBalanceSnapshots = pgTable(
	"debt_account_balance_snapshots",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
		clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
		debtAccountId: uuid("debt_account_id").notNull().references(() => debtAccounts.id, { onDelete: "cascade" }),
		balanceCents: integer("balance_cents").notNull(),
		creditLimitCents: integer("credit_limit_cents"),
		source: text("source").notNull().default("manual"), // manual | tradeline_import | client_reported
		asOf: timestamp("as_of", { withTimezone: true }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("idx_debt_balance_snapshots_agency_id").on(table.agencyId),
		index("idx_debt_balance_snapshots_client_id").on(table.clientId),
		index("idx_debt_balance_snapshots_account_as_of").on(table.debtAccountId, table.asOf),
	],
);
```

### `paydown_plans`: saved simulation (inputs + result)

The result is stored as JSON text so a plan shown to a client can be reproduced exactly later, even after balances change. The existing code stores structured blobs in `text` (`disputeLetters.metadata`). Follow that, or switch to `jsonb` (preferred; add the `jsonb` import).

```ts
export const paydownPlans = pgTable(
	"paydown_plans",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
		clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
		strategy: paydownStrategyEnum("strategy").notNull(),
		monthlyBudgetCents: integer("monthly_budget_cents").notNull(),
		startDate: timestamp("start_date", { withTimezone: true }).notNull(),
		status: text("status").notNull().default("draft"),        // draft | active | archived
		inputSnapshot: text("input_snapshot").notNull(),           // JSON: DebtAccountInput[] at plan time
		resultSummary: text("result_summary").notNull(),           // JSON: totals, payoff order, months
		scheduleJson: text("schedule_json").notNull(),             // JSON: MonthRow[] (bounded; see caps)
		scoreEstimatorId: text("score_estimator_id").notNull().default("band_approximation_v1"),
		scoreEstimateJson: text("score_estimate_json").notNull().default(""),
		engineVersion: text("engine_version").notNull(),           // bump when algorithm changes
		createdByUserId: text("created_by_user_id").notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("idx_paydown_plans_agency_id").on(table.agencyId),
		index("idx_paydown_plans_client_id").on(table.clientId),
		index("idx_paydown_plans_status").on(table.status),
	],
);
```

### `utilization_alerts`

```ts
export const utilizationAlerts = pgTable(
	"utilization_alerts",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
		clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
		debtAccountId: uuid("debt_account_id").references(() => debtAccounts.id, { onDelete: "cascade" }), // null = aggregate
		type: utilizationAlertTypeEnum("type").notNull(),
		status: utilizationAlertStatusEnum("status").notNull().default("open"),
		currentUtilizationBps: integer("current_utilization_bps").notNull(),  // 4120 = 41.20%
		targetThresholdBps: integer("target_threshold_bps").notNull(),        // e.g. 3000
		paydownNeededCents: integer("paydown_needed_cents").notNull(),
		statementCloseDate: timestamp("statement_close_date", { withTimezone: true }),
		estimatedScoreDeltaLow: integer("estimated_score_delta_low"),
		estimatedScoreDeltaHigh: integer("estimated_score_delta_high"),
		scoreEstimatorId: text("score_estimator_id").notNull().default(""),
		dedupeKey: text("dedupe_key").notNull(),  // see Alerts §d
		message: text("message").notNull(),
		acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
		resolvedAt: timestamp("resolved_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
	},
	(table) => [
		index("idx_utilization_alerts_agency_id").on(table.agencyId),
		index("idx_utilization_alerts_client_id").on(table.clientId),
		index("idx_utilization_alerts_debt_account_id").on(table.debtAccountId),
		index("idx_utilization_alerts_status").on(table.status),
		uniqueIndex("idx_utilization_alerts_dedupe_key").on(table.agencyId, table.dedupeKey),
	],
);
```

### Relations

Add `debtAccounts`, `debtAccountBalanceSnapshots`, `paydownPlans` and `utilizationAlerts` as `many(...)` on `agenciesRelations`. Add a `clientsRelations` `many(...)` for each. Note that `clientsRelations` currently only has `one` relations, so its callback signature becomes `({ one, many })`. Add `tradelinesRelations.debtAccounts: many(debtAccounts)`. Each new table gets `agency`/`client` `one(...)` relations, plus `debtAccount`/`tradeline` where applicable, mirroring `disputeItemsRelations`.

### Import from tradelines

`POST /api/clients/[id]/paydown/accounts/import` with `{ creditReportId }` creates or updates one `debt_account` per tradeline that is open and has a parseable balance:
- `balance` / `highCredit` text → cents (strip `$`, `,`, whitespace; reject NaN; treat `""` as 0).
- `highCredit` maps to `creditLimitCents` only for revolving types. For installment loans it's the original loan amount, not a limit.
- `accountType` text → enum by keyword match (`/revolv|credit card|charge/i` → revolving, etc.). Unknown → `other`, flagged for analyst review.
- **APR is not on bureau reports.** Imported accounts get `aprBps = 0` and a "needs APR" UI badge. The simulation must refuse to run (422) for revolving and installment accounts with `aprBps = 0` unless the analyst explicitly confirms 0% (e.g. a promo). This prevents silently wrong avalanche ordering.
- Upsert key: `(clientId, tradelineId)`. Re-importing a newer report updates balances and writes a snapshot.

---

## (b) AVALANCHE vs SNOWBALL SEQUENCING ALGORITHM

### Definitions

- **Avalanche:** after paying every minimum, put all surplus toward the account with the **highest APR**. This minimizes total interest paid.
- **Snowball:** after paying every minimum, put all surplus toward the account with the **smallest current balance**. Accounts get closed out sooner, which helps motivation. It usually costs somewhat more interest.
- Both methods **roll over**: when an account is paid off, its minimum payment is freed up and added to the surplus for the next target. Total monthly outlay stays fixed at the budget.

### Inputs (`src/lib/paydown/types.ts`)

```ts
export interface DebtAccountInput {
	id: string;
	name: string;
	type: "revolving" | "installment" | "heloc" | "collection" | "other";
	balanceCents: number;
	creditLimitCents: number | null;
	aprBps: number;
	promoAprBps?: number | null;
	promoEndsMonthIndex?: number | null;   // resolved from promoAprEndsAt relative to startDate
	minimumPaymentCents: number;
	minPaymentPercentBps?: number | null;
	minPaymentFloorCents?: number | null;
	statementCloseDay?: number | null;
}

export type PaydownStrategy = "avalanche" | "snowball";

export interface SimulateOptions {
	strategy: PaydownStrategy;
	monthlyBudgetCents: number;       // total the client can pay per month, all accounts
	startDate: Date;                  // month 0 = the first payment month
	maxMonths?: number;               // default 600 (50 years); hard cap
	minimumPaymentMode?: "fixed" | "recomputed"; // default "fixed" if minimumPaymentCents > 0 else "recomputed"
	excludeAccountIds?: string[];
}
```

### Output

```ts
export interface MonthRow {
	monthIndex: number;               // 0-based
	date: string;                     // ISO yyyy-mm-01
	targetAccountId: string | null;   // account receiving the surplus this month
	perAccount: Array<{
		id: string;
		startBalanceCents: number;
		interestCents: number;
		paymentCents: number;
		endBalanceCents: number;
		utilizationBps: number | null;  // end-of-month, revolving only
	}>;
	aggregateUtilizationBps: number | null;
	totalPaidCents: number;
	totalInterestCents: number;
	surplusUnusedCents: number;       // > 0 only in the final month
}

export interface PaydownSchedule {
	strategy: PaydownStrategy;
	engineVersion: string;            // e.g. "paydown-engine@1"
	feasible: boolean;
	infeasibleReason?: "budget_below_minimums" | "negative_amortization" | "max_months_exceeded";
	monthsToDebtFree: number | null;
	totalInterestCents: number;
	totalPaidCents: number;
	payoffOrder: Array<{ id: string; paidOffMonthIndex: number }>;
	months: MonthRow[];
	warnings: string[];               // e.g. "Account X APR unknown (0%)", "promo ends month 7"
}
```

### Core loop (pseudocode, implement in `strategy.ts`)

```
function simulatePaydown(accounts, opts): PaydownSchedule
  active = accounts.filter(a => !excluded(a) && a.balanceCents > 0).map(clone)
  validate:
    sumMinimums(month 0) > budget      → return infeasible("budget_below_minimums")
                                          (with shortfallCents in warnings)
  for m in 0 ..< maxMonths:
    if active.every(a => a.balance == 0): break

    // 1. Accrue interest (monthly compounding, simple approximation of daily-periodic-rate cards)
    for a in active with balance > 0:
       rateBps = (a.promoEndsMonthIndex != null && m < a.promoEndsMonthIndex) ? a.promoAprBps : a.aprBps
       a.interest = roundHalfUp(a.balance * rateBps / 10_000 / 12)
       a.balance += a.interest

    // 2. Pay minimums
    remaining = budget
    for a in active with balance > 0:
       min = minimumFor(a, mode)          // see below
       pay = min(min, a.balance)
       a.balance -= pay; a.paid = pay; remaining -= pay
    if remaining < 0: return infeasible("budget_below_minimums")  // recomputed minimums can rise

    // 3. Direct the surplus, cascading if the target is paid off mid-month
    while remaining > 0:
       target = pickTarget(active.filter(balance > 0), strategy)
       if !target: break
       pay = min(remaining, target.balance)
       target.balance -= pay; target.paid += pay; remaining -= pay
       if target.balance == 0: record payoff(target, m)
       // loop continues → leftover rolls to the next target in the same month

    emit MonthRow (incl. utilization per revolving account and aggregate)
    // freed minimums roll over automatically: next month budget is unchanged
    // but fewer accounts consume minimums.

  if not all paid: infeasible("max_months_exceeded")
```

**`pickTarget` ordering (deterministic, with full tie-breaks so results are stable across runs and tests):**

| Strategy  | Primary key                 | Tie-break 1              | Tie-break 2       | Tie-break 3 |
|-----------|-----------------------------|--------------------------|-------------------|-------------|
| avalanche | **effective** APR desc (promo-aware for *this* month) | balance asc | utilization desc | id asc |
| snowball  | current balance asc         | APR desc                 | utilization desc  | id asc      |

Design choices to keep:
- **Re-evaluate the target every month**, not once up front. For avalanche this matters when a promo APR expires mid-plan. The account's effective APR jumps and it should become the target from that month. For snowball, balances shift because of interest, so a re-sort keeps the method faithful. Payoff order is reported from what actually happened.
- **Rollover is implicit.** The budget is constant, and a paid-off account has no minimum, so its freed minimum automatically becomes surplus. Do not add separate rollover bookkeeping, which is a common source of double-counting bugs.
- **Same-month cascade.** If the surplus is bigger than the target's balance, the leftover goes straight to the next target in the same month (the `while` loop). Without it, the payoff date is off by a month.

**Minimum payment model (`minimumFor`):**
- `"fixed"`: use `minimumPaymentCents` (stated on the statement), capped at the balance. Simple and matches what clients see. Default when a stated minimum is known.
- `"recomputed"`: `max(floor, round(balance × percentBps/10_000) + interestThisMonth)`, capped at the balance. Defaults when unset: `floor = 2500` ($25), `percentBps = 100` (1% + interest), a common card formula. Installment accounts always use the fixed payment.
- Because recomputed minimums **shrink** as balances fall, surplus grows over time. That's correct behavior, and the reason budget is held constant.

**Negative amortization guard:** if any account's minimum is lower than its monthly interest and it never becomes a target within `maxMonths`, report `infeasible("negative_amortization")` with the account id in `warnings`. Only reachable when the budget equals the minimums exactly.

**Precision:** all values are integer cents. Interest uses round-half-up per account per month. Document that real issuers use daily periodic rate × average daily balance, so the schedule is an estimate that may differ by a few dollars a month.

**Comparison endpoint:** `POST /simulate` runs **both** strategies on the same inputs and returns `{ avalanche, snowball, delta: { interestSavedByAvalancheCents, monthsDifference, firstPayoffMonth: { avalanche, snowball } } }`. The UI shows this as a two-column comparison plus a stacked balance-over-time chart.

**Extension hook (not in scope):** make `pickTarget` a strategy object (`{ id, compare(a, b, ctx) }`) registered in a map. A later `utilization_first` strategy can then be added without touching the loop. Such a strategy would first bring every card under X%, then switch to avalanche, which is often what credit-repair clients need before a mortgage application. Flag it in the backlog review.

**Unit tests (`paydown-strategy.test.ts`), minimum set:**
1. Single account, known amortization: matches a hand-computed schedule to the cent.
2. Avalanche targets the highest APR; snowball targets the smallest balance (two-account fixture where they differ).
3. Avalanche total interest ≤ snowball total interest across a randomized property test (≈200 random portfolios, same budget). This is the key invariant. Note: it holds in the standard model; promos and recomputed minimums can create rare edge cases, so restrict the property test to fixed-minimum, no-promo fixtures and assert it strictly there.
4. Rollover: after account A is paid off, the next month's payment to B = budget − other minimums.
5. Same-month cascade.
6. Budget < sum of minimums → infeasible with shortfall.
7. Promo APR expiry changes the avalanche target in the correct month.
8. Determinism: tie-break by id when APR and balance are equal.
9. `maxMonths` cap respected.

---

## (c) FICO UTILIZATION SCORE-IMPACT ESTIMATION (swappable)

### Why an interface

Licensing real FICO data or a scoring simulator, versus building a transparent approximation, is an **open business decision**. The rest of the system must not care which one is used. Every caller depends on `ScoreImpactEstimator` and gets a concrete estimator from a registry keyed by id. The id is persisted on each `paydown_plans` and `utilization_alerts` row, so it's always auditable which model produced a number.

### General domain background (non-proprietary)

- "Amounts owed" is commonly cited as about 30% of a FICO score. Revolving utilization (balance ÷ limit) is the main driver within it.
- Scoring models look at **both** overall revolving utilization **and** per-card utilization. A single maxed card can hurt even when overall utilization is low.
- The impact is **stepwise**, not linear. Commonly discussed breakpoints are around 10%, 30%, 50%, 75% and 90%+. Lower is better, but **all cards at exactly $0** reporting can score slightly worse than a small non-zero balance on one card (the "AZEO" all-zero-except-one observation).
- In classic FICO versions (e.g. FICO 8), utilization has **no memory**: once lower balances are reported, the score reflects them. Trended-data models (e.g. FICO 10T) look at balance history, which weakens this.
- Bureaus usually receive the **statement balance** at statement close, not the balance on the payment due date. Timing payments **before the close date** is what changes the reported utilization.
- Actual point changes depend on the whole file (thin vs. thick, derogatories, age, score range). Any estimate has to be a **range with a confidence level**, never a single promised number.

### Interface (`src/lib/paydown/score-impact/types.ts`)

```ts
export interface UtilizationProfile {
	accounts: Array<{
		id: string;
		balanceCents: number;
		creditLimitCents: number | null;
		isClosed: boolean;
		type: "revolving" | "heloc" | "installment" | "collection" | "other";
	}>;
	// Optional context the approximation can use; a licensed model may need more.
	currentScore?: number | null;            // client-provided or from a report, if known
	scoreModel?: "fico8" | "fico9" | "fico10" | "fico10t" | "vantage3" | "vantage4" | "unknown";
	hasMajorDerogatories?: boolean;
	thinFile?: boolean;                      // e.g. < 3 tradelines or < 2 years history
}

export interface ScoreImpactEstimate {
	estimatorId: string;                     // "band_approximation_v1" | "fico_licensed_vX" | ...
	deltaLow: number;                        // points (can be negative)
	deltaHigh: number;
	confidence: "low" | "medium" | "high";
	drivers: Array<{                         // human-readable explanation for UI
		kind: "aggregate_band_change" | "account_band_change" | "all_zero_penalty" | "over_limit";
		accountId?: string;
		fromBand: string;
		toBand: string;
		contributionLow: number;
		contributionHigh: number;
	}>;
	disclaimer: string;                      // always rendered next to the number
}

export interface ScoreImpactEstimator {
	readonly id: string;
	readonly label: string;
	readonly isApproximation: boolean;
	estimate(before: UtilizationProfile, after: UtilizationProfile): Promise<ScoreImpactEstimate>;
	// Batch form for schedules; default impl can loop estimate().
	estimateSeries?(profiles: UtilizationProfile[]): Promise<ScoreImpactEstimate[]>;
}
```

`estimate` is `async` on purpose. A licensed or remote implementation will need network I/O. The approximation simply resolves immediately.

### Registry (`score-impact/index.ts`)

```ts
const estimators: Record<string, () => ScoreImpactEstimator> = {
	band_approximation_v1: () => new BandApproximationEstimator(),
	// fico_licensed_v1: () => new LicensedFicoEstimator(env.FICO_API_KEY, ...),  // future
};
export function getScoreImpactEstimator(id = process.env.SCORE_ESTIMATOR_ID ?? "band_approximation_v1") { ... }
```

- Agency-level override can come later (e.g. `agencies.plan` gates the licensed estimator). For now use an env var plus a default.
- Unknown id → fall back to the approximation and log it. Never throw in the UI path.

### Default implementation: `BandApproximationEstimator`

A transparent, table-driven heuristic. **Every point value below is a placeholder to be tuned or reviewed** (ideally against anonymized before/after outcomes the agency has seen). Keep the table in one exported constant so it's easy to review and replace.

```ts
// Bands are [minBpsInclusive, maxBpsExclusive)
export const UTILIZATION_BANDS = [
	{ id: "zero",   min: 0,     max: 1 },      // exactly 0%
	{ id: "1_9",    min: 1,     max: 1_000 },
	{ id: "10_29",  min: 1_000, max: 3_000 },
	{ id: "30_49",  min: 3_000, max: 5_000 },
	{ id: "50_74",  min: 5_000, max: 7_500 },
	{ id: "75_89",  min: 7_500, max: 9_000 },
	{ id: "90_100", min: 9_000, max: 10_001 },
	{ id: "over",   min: 10_001, max: Infinity },
] as const;

// Relative "penalty points" vs. the best band (1–9%). Placeholder ranges [low, high].
export const AGGREGATE_BAND_PENALTY = {
	zero: [5, 15], "1_9": [0, 0], "10_29": [5, 15], "30_49": [15, 35],
	"50_74": [30, 55], "75_89": [45, 75], "90_100": [60, 95], over: [70, 110],
};
// Per-account penalty is smaller and applies to the WORST revolving account only,
// plus a smaller add-on per additional account at >= 50%.
export const WORST_ACCOUNT_BAND_PENALTY = { ... };   // roughly 1/3 of aggregate, same shape
export const EXTRA_HIGH_UTIL_ACCOUNT_PENALTY = [2, 6]; // per additional account >= 50%, capped at 3
```

Algorithm:
1. Compute aggregate utilization (same inclusion rules as `utilization.ts`) and per-account utilization, for both `before` and `after`.
2. `penalty(profile) = aggregatePenalty + worstAccountPenalty + extraHighUtilPenalty (+ allZeroPenalty if every revolving balance is 0)`, as a `[low, high]` range.
3. `delta = penalty(before) − penalty(after)`, computed as a range: `deltaLow = before.low − after.high` clamped sensibly, `deltaHigh = before.high − after.low`. Then shrink the width when `currentScore` is known, and widen it (and set `confidence = "low"`) for `thinFile`, `hasMajorDerogatories` or `scoreModel = fico10t/unknown`.
4. `confidence`: `"medium"` at best for this estimator. It **never** returns `"high"` (reserved for licensed models).
5. Always return a `drivers[]` breakdown and a `disclaimer`, e.g. *"Educational estimate based on general utilization patterns. Not a FICO® score or a guarantee of any score change."*

Schedule integration: for a `PaydownSchedule`, build a `UtilizationProfile` per month from `MonthRow.perAccount`, and call `estimateSeries` relative to month 0. The UI plots an estimated range band, not a line, over the balance chart and marks the months where a band boundary is crossed.

### Compliance guardrails (important for a credit repair org)

- **CROA** (Credit Repair Organizations Act) and the FTC prohibit misleading representations about results. All score figures must be shown as **ranges** with the disclaimer, labeled "estimate", with no language like "will increase your score by". Add a unit test asserting that every `ScoreImpactEstimate` has a non-empty `disclaimer` and `deltaLow <= deltaHigh`.
- Don't call the approximation "FICO" in the UI. Call it "Estimated score impact (approximation)". "FICO" is a registered trademark, and licensing is the open question.

### Swapping in a licensed model later

- Implement `ScoreImpactEstimator` with `isApproximation = false`, `id = "fico_licensed_v1"`.
- It may require extra profile fields (full tradeline file). Pass them through an optional `extended?: unknown` property on `UtilizationProfile`, or a separate `ScoreImpactContext` param. Decide when the vendor API is known.
- Persisted `scoreEstimatorId` and `engineVersion` keep old plans explainable after the swap.

---

## (d) RAPID-RESCORE TRIGGER ALERTS

### Context

A **rapid rescore** is a lender-initiated (typically mortgage-lender) request that gets the bureaus to update a consumer file within days, using proof of a paydown, instead of waiting for the next monthly reporting cycle. A credit repair agency **can't order one directly**. The agency's role is to (1) spot when a modest, well-timed paydown would push the client into a better utilization band, (2) tell the client exactly how much to pay and by when, and (3) where a loan is in progress, prompt the client to ask their loan officer for a rapid rescore, with documentation (paid statement or creditor letter). The alerts are built around that workflow.

### Trigger rules (`src/lib/paydown/alerts.ts`, pure function)

```ts
export interface AlertConfig {
	thresholdsBps: number[];          // default [9000, 7500, 5000, 3000, 1000], aligned with UTILIZATION_BANDS
	nearWindowBps: number;            // default 500: alert if within 5 points ABOVE a threshold
	maxPaydownCents?: number;         // optional: only alert if the paydown needed is <= this (client capacity)
	closeWindowDays: number;          // default 10: "statement_close_window" when close is within N days
	minScoreDeltaHigh?: number;       // optional: suppress if estimator says < N points upside
}

export function evaluateUtilizationAlerts(
	accounts: Array<DebtAccountInput & { isClosed: boolean }>,
	now: Date,
	config: AlertConfig,
	estimator?: ScoreImpactEstimator,
): Promise<AlertCandidate[]>;
```

For each **revolving account** with a limit, and once for the **aggregate**:
1. `util = balance / limit` (bps).
2. Find the **next lower threshold** `T` with `T < util`. If `util − T ≤ nearWindowBps` → candidate `account_near_threshold` (or `aggregate_near_threshold`).
   - `paydownNeededCents = ceil(balance − (T − 1bp) × limit)`, i.e. the amount needed to report **strictly below** T, plus a safety margin of `max($5, 0.5% of limit)` for posting lag and interest. For the aggregate, the needed amount is computed against total limits, and the UI suggests which card(s) to pay using the active plan's strategy order. Optionally, also prefer paying the account whose own per-card band would also drop.
3. `balance > limit` → `account_over_limit` (always alert, highest priority).
4. If a near-threshold candidate exists **and** the account's next statement close (from `statementCloseDay`, clamped to month length, in the agency's timezone; default UTC until agencies get a tz column) is within `closeWindowDays` → upgrade it to / also emit `statement_close_window` with `statementCloseDate` set and the message *"Pay $X to {creditor} before {date} to report under {T}%."*
5. If an estimator is provided, compute `before`/`after` impact for the specific paydown and attach `deltaLow`/`deltaHigh` + `estimatorId`. Suppress if `minScoreDeltaHigh` is set and not met.
6. If `maxPaydownCents` is set and `paydownNeededCents` exceeds it → drop the candidate (unrealistic ask).

### Dedupe and lifecycle

- `dedupeKey = ${clientId}:${debtAccountId ?? "aggregate"}:${type}:${thresholdBps}:${closeDate ?? "na"}`. Insert with `onConflictDoNothing()` on `(agencyId, dedupeKey)` so repeated evaluations don't spam.
- On each evaluation, any `open`/`acknowledged` alert whose condition is **no longer true** (balance now below T, or the close date passed) → `resolved` with `resolvedAt`.
- Analyst actions: `acknowledged` (seen, client contacted) or `dismissed` (not actionable). Both via PATCH, with audit timestamps.

### When evaluation runs

1. **Synchronously after any balance change**: account PATCH, tradeline import, manual balance update. Cheap, because it's one client's accounts.
2. **Daily scheduled sweep** for close-window timing (alerts depend on the calendar, not just data). Options, to be confirmed with Jordan:
   - Vercel Cron (`vercel.json` → `crons`) hitting `POST /api/internal/paydown/evaluate-alerts`, protected by a `CRON_SECRET` header, iterating clients with any revolving `debt_accounts` in batches.
   - Or defer the cron and evaluate lazily when a client workspace or the dashboard is opened. Simpler, but misses the "nobody looked this week" case.
3. **No outbound notifications (email/SMS) in this phase.** Alerts appear in the client workspace and as a count on the dashboard. Outbound delivery is a backlog question (it brings consent and TCPA considerations if clients are texted).

### UI

- Client workspace → "Paydown" tab → **Alerts** list sorted by priority: over-limit → close-window → near-threshold. Each alert shows: creditor/aggregate, current %, target %, **"Pay $X by {date}"**, the estimated score range with disclaimer, and buttons for Acknowledge, Dismiss and "Copy client message".
- A "Rapid rescore prep" helper on an alert: a checklist (payment confirmation, updated statement or creditor letter, ask the loan officer to submit a rapid rescore) with copy-ready text. No automation toward bureaus or lenders.

### Unit tests (`paydown-alerts.test.ts`)

1. 32% on a $1,000 limit with a 30% threshold and 5% window → alert, paydown ≈ $20 + margin.
2. 36% → no near-threshold alert (outside the window).
3. Over limit → `account_over_limit`.
4. Close date in 3 days → `statement_close_window` with the correct date, including the Feb 30 → Feb 28/29 clamp.
5. Aggregate near threshold while every individual card is below its own window → aggregate alert only.
6. Same inputs evaluated twice → same dedupe keys (idempotent).
7. Condition cleared → candidate is absent, so the reconciler marks the existing alert `resolved`.

---

## API SURFACE (summary)

All routes follow the existing guard sequence (rate limit → session → agency by owner → client by `(id, agencyId)`) and validate bodies with Zod schemas added to `src/lib/validations.ts`:

| Method | Route | Purpose |
|---|---|---|
| GET/POST | `/api/clients/[id]/paydown/accounts` | List / create debt accounts |
| PATCH/DELETE | `/api/clients/[id]/paydown/accounts/[accountId]` | Update (writes snapshot + re-evaluates alerts) / delete |
| POST | `/api/clients/[id]/paydown/accounts/import` | Seed/refresh from a credit report's tradelines |
| POST | `/api/clients/[id]/paydown/simulate` | Stateless: `{ monthlyBudgetCents, startDate?, minimumPaymentMode? }` → both schedules + delta + score estimate series |
| GET/POST | `/api/clients/[id]/paydown/plans` | List / save a plan (persists inputs, result, estimator id, engine version) |
| GET/PATCH | `/api/clients/[id]/paydown/alerts` | List open alerts / acknowledge or dismiss |
| POST | `/api/internal/paydown/evaluate-alerts` | (Optional) cron sweep, `CRON_SECRET`-protected |

Validation highlights: `aprBps` 0–9999 (0–99.99%); money ≥ 0 and ≤ 2,000,000,000 cents; `statementCloseDay` 1–31; `monthlyBudgetCents` > 0; at most 50 accounts per simulation; `maxMonths` ≤ 600. Return 422 with field errors for revolving accounts missing an APR unless `aprConfirmedZero: true`.

**Team-member access:** existing routes resolve the agency only via `agencies.ownerId`. If `team_members` access is expected in this phase, it needs a shared `getAgencyForUser` helper first. Raise this in backlog review; don't fork the pattern here.

---

## STEP-BY-STEP TASKS

1. **UPDATE `schema.ts`**: add the enums, four tables and relations above (add `boolean`/`jsonb` imports if adopting them). `npm run db:generate` → review `drizzle/0003_*.sql` → `npm run db:migrate`.
2. **UPDATE `types/index.ts` + `validations.ts`**: inferred types, `as const` tuples and Zod schemas.
3. **CREATE `src/lib/paydown/money.ts` + `utilization.ts`** with tests.
4. **CREATE `strategy.ts`** with the full test list in (b), including the property test.
5. **CREATE the `score-impact/` interface, registry and `BandApproximationEstimator`** with tests (range ordering, disclaimer present, monotonicity: lower utilization never produces a lower estimate).
6. **CREATE `alerts.ts`** with the tests in (d).
7. **CREATE the API routes** (accounts → import → simulate → plans → alerts), each with Zod validation and agency scoping. Add route-level unit tests where the existing suite allows.
8. **CREATE the UI components** and mount the Paydown tab in `clients/[id]/page.tsx`.
9. **(Optional, gated on decision) ADD the cron sweep** and `vercel.json` `crons` entry.
10. **E2E** (`tests/e2e/paydown.sh`, agent-browser): add 3 cards → run compare → verify avalanche interest ≤ snowball → edit a balance to 32% → verify the alert appears → acknowledge it.

## VALIDATION COMMANDS

```bash
npm run lint
npx tsc --noEmit
npm run test:run
npm run build
npm run test:e2e   # with dev server running
```

## ACCEPTANCE CRITERIA

- [ ] Every new table is agency- and client-scoped. No route returns another agency's data (test with two agencies).
- [ ] Simulation is deterministic, cent-exact against the hand-computed fixtures, and avalanche ≤ snowball interest on the property-test fixtures.
- [ ] Score impact always appears as a range with a disclaimer and the estimator id. The UI never says "FICO" for the approximation.
- [ ] Replacing the estimator requires only a new class + registry entry (demonstrated with a `FakeEstimator` in tests).
- [ ] Alerts are idempotent, auto-resolve, and compute the "pay $X by date" amount correctly, including the statement-close clamp.
- [ ] Lint, typecheck, unit tests and build all pass.

## OPEN QUESTIONS FOR JORDAN (check against BACKLOG.md / scoreos-prd.docx)

1. Is this actually "Phase 3" in the backlog, and is it called "Paydown Strategy Agent"? Does "agent" imply an LLM-driven advisor, or is a deterministic engine + UI (as planned here) the intended v1?
2. **FICO licensing vs. approximation**: who owns that decision and when? This plan ships the approximation behind the interface either way.
3. Should a `utilization_first` (pre-mortgage) strategy be in v1, given it's arguably the most relevant one for credit-repair clients?
4. Team-member access: owner-only (current pattern) or `team_members` too?
5. Cron sweep now, or lazy evaluation only?
6. Any client-facing view (client portal), or analyst-only for now?
7. Should outbound alert delivery (email/SMS) be scoped, and what are the consent requirements?
