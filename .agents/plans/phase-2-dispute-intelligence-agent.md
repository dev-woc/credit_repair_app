# Feature: Phase 2 — Dispute Intelligence Agent

---

## Feature Description

Build the Dispute Intelligence Agent (Agent 01) — the core P0 AI agent in ScoreOS. This agent analyzes client credit report data, identifies disputable items, ranks them by estimated score impact and removal probability, selects the optimal dispute strategy per item, and generates unique FCRA-compliant dispute letters using Claude. All AI output requires agency review before dispatch. No letters are ever auto-sent.

This phase adds:
1. **Credit report data model** — tables for storing parsed credit report items (accounts, inquiries, public records) per client per bureau
2. **Dispute workflow data model** — tables for dispute rounds, individual disputes, dispute letters, and bureau responses
3. **Credit report import** — manual entry of credit report items (PDF parsing is out of scope for Phase 2; agencies enter account data manually or via structured JSON import)
4. **AI dispute analysis** — Claude-powered analysis that ranks disputable items, selects strategies, and generates unique letters
5. **Dispute management UI** — dashboard pages for viewing credit items, running AI analysis, reviewing/approving letters, tracking dispute status
6. **FCRA investigation tracking** — 30/45-day deadline tracking with alerts

## User Stories

**Agency Analyst:**
- As an analyst, I want to add a client's credit report items into the system so the AI can analyze what to dispute.
- As an analyst, I want the Dispute Intelligence Agent to tell me which items to dispute first and why, so I'm not spending 2 hours manually reading each credit report.
- As an analyst, I want to review and approve each AI-generated dispute letter before it's marked ready to send, so I maintain control and FCRA compliance.
- As an analyst, I want to track the status of all open disputes (sent, pending response, resolved) so I know which clients need follow-up.

**Agency Owner:**
- As an agency owner, I want a dashboard view of all active disputes across my clients, so I can see my team's workload and bureau response rates.
- As an agency owner, I want to be alerted when a bureau investigation deadline is approaching (7-day and 1-day warnings) so nothing slips through.

## Problem Statement

Credit repair agencies manually read tri-bureau credit reports (often 20-40 pages each), identify disputable items, research the optimal dispute strategy per item type, and write unique letters for each client. This process takes 2-4 hours per client per dispute round. Agencies using template letters risk FCRA violations and bureau blacklisting.

## Solution Statement

Build an AI-powered dispute intelligence system that ingests structured credit report data, uses Claude to analyze and rank disputable items by impact and removal probability, selects bureau-specific dispute strategies, and generates unique evidence-based dispute letters. Every letter is unique per client (FCRA compliance). Every letter requires agency approval before dispatch (no auto-send). All AI outputs are persisted to the database immediately.

## Feature Metadata

**Feature Type**: New Capability (AI agent + dispute workflow)
**Estimated Complexity**: High
**Primary Systems Affected**: Database schema (new tables), AI integration (Claude API), API routes, dashboard UI
**Dependencies**: Phase 1 complete (agencies, clients, contracts schema), `@anthropic-ai/sdk` (new dependency to install)

---

## CONTEXT REFERENCES

### Relevant Codebase Files — READ BEFORE IMPLEMENTING

- `src/lib/db/schema.ts` — Current schema with agencies, clients, clientContracts tables. Add new tables here.
- `src/lib/db/index.ts` — DB client using Neon serverless + Drizzle. Import as `import { db } from "@/lib/db"`.
- `src/types/index.ts` — Current types. Add new types for credit items, disputes, letters.
- `src/lib/validations.ts` — Current Zod schemas. Add dispute-related validations.
- `src/lib/contract-templates.ts` — Template function pattern. Mirror this pattern for dispute letter prompt construction.
- `src/app/api/profile/route.ts` — API route pattern: rate limit -> auth -> scope -> logic -> response.
- `src/lib/auth/server.ts` — `auth.getSession()` returns `{ data: { user: { id, email, name } } }`.
- `src/lib/rate-limit.ts` — Rate limiters. Add a new AI-specific rate limiter.
- `package.json` — Current deps. `@anthropic-ai/sdk` is NOT installed yet.
- `drizzle.config.ts` — Schema path `./src/lib/db/schema.ts`, migrations out to `./drizzle`.

### New Files to Create

**Schema & DB:**
- `src/lib/db/schema.ts` — ADD new tables: `credit_report_items`, `dispute_rounds`, `disputes`, `dispute_letters`

**Types:**
- `src/types/index.ts` — ADD types for CreditReportItem, DisputeRound, Dispute, DisputeLetter, DisputeStrategy, Bureau, etc.

**Validations:**
- `src/lib/validations.ts` — ADD schemas for credit item entry, dispute creation, letter approval

**AI:**
- `src/lib/ai/client.ts` — Anthropic SDK client singleton
- `src/lib/ai/dispute-agent.ts` — Dispute Intelligence Agent: analysis + letter generation logic
- `src/lib/ai/prompts/dispute-analysis.ts` — System + user prompt templates for dispute analysis
- `src/lib/ai/prompts/dispute-letter.ts` — System + user prompt templates for letter generation

**API Routes:**
- `src/app/api/clients/[id]/credit-items/route.ts` — GET (list) + POST (add credit items)
- `src/app/api/clients/[id]/credit-items/[itemId]/route.ts` — PUT (update) + DELETE (remove)
- `src/app/api/clients/[id]/disputes/route.ts` — GET (list dispute rounds) + POST (create new dispute round)
- `src/app/api/clients/[id]/disputes/[roundId]/route.ts` — GET (round detail with disputes + letters)
- `src/app/api/clients/[id]/disputes/[roundId]/analyze/route.ts` — POST (trigger AI analysis)
- `src/app/api/clients/[id]/disputes/[roundId]/letters/[letterId]/route.ts` — PUT (approve/reject letter)
- `src/app/api/clients/[id]/disputes/[roundId]/letters/[letterId]/regenerate/route.ts` — POST (regenerate letter)
- `src/app/api/disputes/dashboard/route.ts` — GET (agency-wide dispute dashboard data)

**Dashboard Pages:**
- `src/app/(dashboard)/clients/[id]/credit-report/page.tsx` — Credit report items view + add form
- `src/app/(dashboard)/clients/[id]/disputes/page.tsx` — Client dispute rounds list
- `src/app/(dashboard)/clients/[id]/disputes/[roundId]/page.tsx` — Dispute round detail: AI analysis results, letters, approval
- `src/app/(dashboard)/disputes/page.tsx` — Agency-wide dispute dashboard

**Components:**
- `src/components/disputes/credit-item-form.tsx` — Form to add/edit credit report items
- `src/components/disputes/credit-items-table.tsx` — Table showing all credit items for a client
- `src/components/disputes/dispute-analysis-card.tsx` — Card showing AI analysis for a disputable item
- `src/components/disputes/dispute-letter-preview.tsx` — Letter text display with approve/reject/regenerate actions
- `src/components/disputes/dispute-status-badge.tsx` — Status pill for dispute lifecycle
- `src/components/disputes/dispute-round-card.tsx` — Summary card for a dispute round
- `src/components/disputes/dispute-dashboard-stats.tsx` — Agency-wide dispute stats

**Hooks:**
- `src/hooks/use-credit-items.ts` — Fetch + mutate credit items for a client
- `src/hooks/use-disputes.ts` — Fetch + mutate disputes for a client
- `src/hooks/use-dispute-dashboard.ts` — Fetch agency-wide dispute stats

**Tests:**
- `src/lib/__tests__/dispute-validations.test.ts` — Validation schema tests
- `src/lib/__tests__/dispute-agent.test.ts` — AI agent unit tests (mocked Claude responses)
- `tests/e2e/dispute-workflow.sh` — E2E: add credit items, run analysis, approve letter

### Relevant Documentation

- [Anthropic TypeScript SDK](https://docs.anthropic.com/en/api/client-sdks/typescript)
  - Section: Installation, client creation, messages API
  - Why: All AI calls use the `@anthropic-ai/sdk` package
- [FCRA Section 611 — Procedure in Case of Disputed Accuracy](https://www.law.cornell.edu/uscode/text/15/1681i)
  - Section: Investigation deadlines (30 days, extendable to 45)
  - Why: Dispute deadline tracking logic
- [Drizzle ORM relations](https://orm.drizzle.team/docs/rqb)
  - Section: One-to-many, many-to-one
  - Why: Credit items -> disputes -> letters relation chain

---

## Patterns to Follow

### API Route Pattern (mirror existing routes)
```typescript
import { eq, and, desc } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, clients, creditReportItems } from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 1. Rate limit
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = apiRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  // 2. Auth
  const { data } = await auth.getSession();
  const user = data?.user;
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // 3. Scope to agency
  const agency = await db.query.agencies.findFirst({
    where: eq(agencies.ownerId, user.id),
  });
  if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

  // 4. Verify client belongs to agency
  const { id: clientId } = await params;
  const client = await db.query.clients.findFirst({
    where: and(eq(clients.id, clientId), eq(clients.agencyId, agency.id)),
  });
  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  // 5. Business logic
  const items = await db.query.creditReportItems.findMany({
    where: eq(creditReportItems.clientId, client.id),
    orderBy: [desc(creditReportItems.createdAt)],
  });

  // 6. Typed response
  return NextResponse.json({ items });
}
```

### AI Client Pattern
```typescript
// src/lib/ai/client.ts
import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    });
  }
  return client;
}
```

### AI Call Pattern (always persist output before returning)
```typescript
// In dispute-agent.ts
const response = await anthropic.messages.create({
  model: "claude-sonnet-4-6",
  max_tokens: 4096,
  system: systemPrompt,
  messages: [{ role: "user", content: userPrompt }],
});

const content = response.content[0]?.type === "text" ? response.content[0].text : "";

// ALWAYS persist to DB before returning
const [letter] = await db.insert(disputeLetters).values({
  disputeId: dispute.id,
  agencyId: agency.id,
  content,
  status: "pending_review",
  modelUsed: "claude-sonnet-4-6",
}).returning();

return letter;
```

### Multi-Tenant Scoping
Every query involving client data MUST include agency scoping:
```typescript
// CORRECT: scope by agency
where: and(eq(clients.id, clientId), eq(clients.agencyId, agency.id))

// WRONG: trust client-supplied agencyId
where: eq(clients.id, clientId)  // Missing agency scope!
```

### Naming Conventions
- Files: kebab-case (`credit-item-form.tsx`, `dispute-agent.ts`)
- Components: PascalCase (`CreditItemForm`, `DisputeLetterPreview`)
- DB columns: snake_case (`credit_report_items`, `dispute_strategy`, `bureau_name`)
- TypeScript vars/props: camelCase (`creditItems`, `disputeStrategy`, `bureauName`)

---

## IMPLEMENTATION PLAN

### Implementation Phase 1: Database Schema + Types + Validations

Add all new tables, types, and validation schemas for the dispute intelligence system.

### Implementation Phase 2: AI Integration Layer

Install `@anthropic-ai/sdk`, create the AI client, prompt templates, and dispute agent logic.

### Implementation Phase 3: API Routes — Credit Items

Build the credit report item CRUD API routes.

### Implementation Phase 4: API Routes — Disputes + AI Analysis

Build dispute round management, AI analysis trigger, letter approval routes.

### Implementation Phase 5: Dashboard UI — Credit Report Items

Build the credit report items page with add/edit form and table view.

### Implementation Phase 6: Dashboard UI — Dispute Workflow

Build the dispute rounds list, detail page with AI analysis results, letter preview, and approval flow.

### Implementation Phase 7: Agency-Wide Dispute Dashboard

Build the disputes overview page showing all active disputes across clients.

### Implementation Phase 8: Tests + Validation

Unit tests, integration tests, E2E tests.

---

## STEP-BY-STEP TASKS

### Task 1: Add Database Schema — Credit Report Items Table

**File:** `src/lib/db/schema.ts`
**Action:** ADD the `creditReportItems` table after the `clientContracts` table.

```typescript
export const creditReportItems = pgTable(
  "credit_report_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
    agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
    bureau: text("bureau").notNull(), // "equifax" | "experian" | "transunion"
    itemType: text("item_type").notNull(), // "account" | "inquiry" | "public_record" | "collection"
    creditorName: text("creditor_name").notNull(),
    accountNumber: text("account_number").notNull().default(""), // last 4 or masked
    accountType: text("account_type").notNull().default(""), // "revolving" | "installment" | "mortgage" | "collection" | "other"
    balance: text("balance").notNull().default("0"), // stored as text to avoid float issues
    creditLimit: text("credit_limit").notNull().default("0"),
    paymentStatus: text("payment_status").notNull().default(""), // "current" | "late_30" | "late_60" | "late_90" | "late_120" | "charge_off" | "collection"
    dateOpened: text("date_opened").notNull().default(""),
    dateReported: text("date_reported").notNull().default(""),
    remarks: text("remarks").notNull().default(""),
    isNegative: text("is_negative").notNull().default("false"), // "true" | "false" — text for Drizzle simplicity
    isDisputable: text("is_disputable").notNull().default("unknown"), // "true" | "false" | "unknown"
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_credit_items_client_id").on(table.clientId),
    index("idx_credit_items_agency_id").on(table.agencyId),
    index("idx_credit_items_bureau").on(table.bureau),
    index("idx_credit_items_item_type").on(table.itemType),
  ],
);
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 2: Add Database Schema — Dispute Rounds Table

**File:** `src/lib/db/schema.ts`
**Action:** ADD the `disputeRounds` table after `creditReportItems`.

A "dispute round" represents a batch of disputes sent together in one cycle. Agencies typically send disputes in rounds (e.g., Round 1 targets the weakest items, Round 2 escalates).

```typescript
export const disputeRounds = pgTable(
  "dispute_rounds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
    agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
    roundNumber: text("round_number").notNull().default("1"),
    status: text("status").notNull().default("draft"), // "draft" | "analyzing" | "reviewed" | "sent" | "completed"
    analysisCompletedAt: timestamp("analysis_completed_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_dispute_rounds_client_id").on(table.clientId),
    index("idx_dispute_rounds_agency_id").on(table.agencyId),
    index("idx_dispute_rounds_status").on(table.status),
  ],
);
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 3: Add Database Schema — Disputes Table

**File:** `src/lib/db/schema.ts`
**Action:** ADD the `disputes` table after `disputeRounds`.

Each dispute represents one item being disputed with one bureau.

```typescript
export const disputes = pgTable(
  "disputes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roundId: uuid("round_id").notNull().references(() => disputeRounds.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
    agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
    creditItemId: uuid("credit_item_id").notNull().references(() => creditReportItems.id, { onDelete: "cascade" }),
    bureau: text("bureau").notNull(), // "equifax" | "experian" | "transunion"
    disputeStrategy: text("dispute_strategy").notNull().default(""), // "factual" | "metro2" | "goodwill" | "validation" | "identity_theft"
    disputeReason: text("dispute_reason").notNull().default(""),
    estimatedRemovalProbability: text("estimated_removal_probability").notNull().default(""), // "high" | "medium" | "low"
    estimatedScoreImpact: text("estimated_score_impact").notNull().default(""), // e.g., "+15 to +25 points"
    status: text("status").notNull().default("pending"), // "pending" | "letter_generated" | "approved" | "sent" | "investigating" | "resolved_deleted" | "resolved_verified" | "resolved_updated"
    investigationDeadline: timestamp("investigation_deadline", { withTimezone: true }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    bureauResponse: text("bureau_response").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_disputes_round_id").on(table.roundId),
    index("idx_disputes_client_id").on(table.clientId),
    index("idx_disputes_agency_id").on(table.agencyId),
    index("idx_disputes_credit_item_id").on(table.creditItemId),
    index("idx_disputes_status").on(table.status),
    index("idx_disputes_deadline").on(table.investigationDeadline),
  ],
);
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 4: Add Database Schema — Dispute Letters Table

**File:** `src/lib/db/schema.ts`
**Action:** ADD the `disputeLetters` table after `disputes`.

Each letter is a unique AI-generated document tied to one dispute. Letters can be regenerated (creating new rows, not overwriting).

```typescript
export const disputeLetters = pgTable(
  "dispute_letters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    disputeId: uuid("dispute_id").notNull().references(() => disputes.id, { onDelete: "cascade" }),
    agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    status: text("status").notNull().default("pending_review"), // "pending_review" | "approved" | "rejected" | "superseded"
    reviewedBy: text("reviewed_by"), // userId of the reviewer
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),
    modelUsed: text("model_used").notNull().default("claude-sonnet-4-6"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_letters_dispute_id").on(table.disputeId),
    index("idx_letters_agency_id").on(table.agencyId),
    index("idx_letters_status").on(table.status),
  ],
);
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 5: Add Drizzle Relations for New Tables

**File:** `src/lib/db/schema.ts`
**Action:** ADD relations for all new tables. Also update existing `agencies` and `clients` relations to include the new tables.

```typescript
// Update agenciesRelations to add:
creditReportItems: many(creditReportItems),
disputeRounds: many(disputeRounds),
disputes: many(disputes),
disputeLetters: many(disputeLetters),

// Update clientsRelations to add:
creditReportItems: many(creditReportItems),
disputeRounds: many(disputeRounds),
disputes: many(disputes),

// ADD new relations:
export const creditReportItemsRelations = relations(creditReportItems, ({ one, many }) => ({
  client: one(clients, { fields: [creditReportItems.clientId], references: [clients.id] }),
  agency: one(agencies, { fields: [creditReportItems.agencyId], references: [agencies.id] }),
  disputes: many(disputes),
}));

export const disputeRoundsRelations = relations(disputeRounds, ({ one, many }) => ({
  client: one(clients, { fields: [disputeRounds.clientId], references: [clients.id] }),
  agency: one(agencies, { fields: [disputeRounds.agencyId], references: [agencies.id] }),
  disputes: many(disputes),
}));

export const disputesRelations = relations(disputes, ({ one, many }) => ({
  round: one(disputeRounds, { fields: [disputes.roundId], references: [disputeRounds.id] }),
  client: one(clients, { fields: [disputes.clientId], references: [clients.id] }),
  agency: one(agencies, { fields: [disputes.agencyId], references: [agencies.id] }),
  creditItem: one(creditReportItems, { fields: [disputes.creditItemId], references: [creditReportItems.id] }),
  letters: many(disputeLetters),
}));

export const disputeLettersRelations = relations(disputeLetters, ({ one }) => ({
  dispute: one(disputes, { fields: [disputeLetters.disputeId], references: [disputes.id] }),
  agency: one(agencies, { fields: [disputeLetters.agencyId], references: [agencies.id] }),
}));
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 6: Add TypeScript Types

**File:** `src/types/index.ts`
**Action:** ADD types for all new schema tables and domain enums.

```typescript
import type { creditReportItems, disputeLetters, disputeRounds, disputes } from "@/lib/db/schema";

// Inferred types
export type CreditReportItem = InferSelectModel<typeof creditReportItems>;
export type DisputeRound = InferSelectModel<typeof disputeRounds>;
export type Dispute = InferSelectModel<typeof disputes>;
export type DisputeLetter = InferSelectModel<typeof disputeLetters>;

// Domain enums
export type Bureau = "equifax" | "experian" | "transunion";
export type CreditItemType = "account" | "inquiry" | "public_record" | "collection";
export type AccountType = "revolving" | "installment" | "mortgage" | "collection" | "other";
export type PaymentStatus = "current" | "late_30" | "late_60" | "late_90" | "late_120" | "charge_off" | "collection";
export type DisputeStrategy = "factual" | "metro2" | "goodwill" | "validation" | "identity_theft";
export type DisputeStatus = "pending" | "letter_generated" | "approved" | "sent" | "investigating" | "resolved_deleted" | "resolved_verified" | "resolved_updated";
export type DisputeRoundStatus = "draft" | "analyzing" | "reviewed" | "sent" | "completed";
export type LetterStatus = "pending_review" | "approved" | "rejected" | "superseded";
export type RemovalProbability = "high" | "medium" | "low";

// Compound types
export interface DisputeWithLetter extends Dispute {
  letters: DisputeLetter[];
  creditItem: CreditReportItem;
}

export interface DisputeRoundWithDisputes extends DisputeRound {
  disputes: DisputeWithLetter[];
}

// AI analysis result shape (returned by Claude, persisted as disputes)
export interface DisputeAnalysisItem {
  creditItemId: string;
  bureau: Bureau;
  strategy: DisputeStrategy;
  reason: string;
  removalProbability: RemovalProbability;
  estimatedScoreImpact: string;
  priorityRank: number;
  supportingDocuments: string[];
}

export interface DisputeAnalysisResult {
  items: DisputeAnalysisItem[];
  summary: string;
}
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 7: Add Zod Validation Schemas

**File:** `src/lib/validations.ts`
**Action:** ADD validation schemas for credit item entry, dispute creation, and letter approval.

```typescript
// --- Credit Report Item ---
export const bureauSchema = z.enum(["equifax", "experian", "transunion"]);
export const creditItemTypeSchema = z.enum(["account", "inquiry", "public_record", "collection"]);
export const accountTypeSchema = z.enum(["revolving", "installment", "mortgage", "collection", "other"]);
export const paymentStatusSchema = z.enum(["current", "late_30", "late_60", "late_90", "late_120", "charge_off", "collection"]);

export const creditItemSchema = z.object({
  bureau: bureauSchema,
  itemType: creditItemTypeSchema,
  creditorName: z.string().min(1, "Creditor name is required").max(200),
  accountNumber: z.string().max(50).optional().or(z.literal("")),
  accountType: accountTypeSchema.optional(),
  balance: z.string().regex(/^\d+(\.\d{1,2})?$/, "Must be a valid dollar amount").optional().or(z.literal("")),
  creditLimit: z.string().regex(/^\d+(\.\d{1,2})?$/, "Must be a valid dollar amount").optional().or(z.literal("")),
  paymentStatus: paymentStatusSchema.optional(),
  dateOpened: z.string().max(20).optional().or(z.literal("")),
  dateReported: z.string().max(20).optional().or(z.literal("")),
  remarks: z.string().max(500).optional().or(z.literal("")),
  isNegative: z.enum(["true", "false"]).optional(),
});

export const creditItemBatchSchema = z.object({
  items: z.array(creditItemSchema).min(1, "At least one item is required").max(100, "Maximum 100 items per batch"),
});

// --- Dispute ---
export const disputeRoundCreateSchema = z.object({
  roundNumber: z.string().regex(/^\d+$/, "Round number must be a number").optional(),
});

export const disputeLetterApprovalSchema = z.object({
  action: z.enum(["approve", "reject"]),
  rejectionReason: z.string().max(500).optional(),
});

export const disputeStatusUpdateSchema = z.object({
  status: z.enum(["sent", "investigating", "resolved_deleted", "resolved_verified", "resolved_updated"]),
  bureauResponse: z.string().max(2000).optional(),
  investigationDeadline: z.string().optional(), // ISO date string
});
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 8: Install @anthropic-ai/sdk

**Action:** Install the Anthropic TypeScript SDK.

```bash
npm install @anthropic-ai/sdk
```

**VALIDATE:**
```bash
node -e "require('@anthropic-ai/sdk')" && echo "OK"
```

### Task 9: Create AI Client Singleton

**File:** `src/lib/ai/client.ts` (NEW)
**Action:** CREATE the Anthropic client singleton.

```typescript
import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error("ANTHROPIC_API_KEY environment variable is not set");
    }
    client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }
  return client;
}
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 10: Create Dispute Analysis Prompt Templates

**File:** `src/lib/ai/prompts/dispute-analysis.ts` (NEW)
**Action:** CREATE system and user prompt builders for dispute analysis.

The system prompt establishes Claude as a credit repair dispute strategist. The user prompt provides the client's credit report items and asks for ranked disputable items with strategies.

```typescript
import type { CreditReportItem } from "@/types";

export function buildDisputeAnalysisSystemPrompt(): string {
  return `You are an expert credit repair dispute strategist working for a credit repair agency. Your job is to analyze a client's credit report items and identify which items are disputable, rank them by priority, and recommend the optimal dispute strategy for each.

IMPORTANT RULES:
- You are analyzing on behalf of a licensed credit repair agency
- All disputes must comply with FCRA (Fair Credit Reporting Act)
- Only recommend disputing items that are genuinely inaccurate, incomplete, unverifiable, or outdated
- Never recommend disputing accurate, verifiable negative information just to try to get it removed
- Each dispute must have a specific, evidence-based reason
- Differentiate strategy by item type:
  * Late payments: goodwill letter (if otherwise good history) or factual dispute (if dates/amounts wrong)
  * Errors/duplicates: factual dispute citing specific inaccuracy
  * Unverifiable items: Metro 2 challenge requesting verification of data furnisher compliance
  * Collections: validation request under FDCPA, or factual dispute if amounts/dates wrong
  * Identity theft items: Section 605B request with police report reference
- Rank items by: (1) estimated score impact if removed, (2) probability of successful removal
- Consider the client's overall credit profile when estimating score impact

RESPONSE FORMAT:
You must respond with valid JSON matching this structure:
{
  "items": [
    {
      "creditItemId": "<uuid of the credit item>",
      "bureau": "equifax" | "experian" | "transunion",
      "strategy": "factual" | "metro2" | "goodwill" | "validation" | "identity_theft",
      "reason": "<specific reason this item should be disputed>",
      "removalProbability": "high" | "medium" | "low",
      "estimatedScoreImpact": "<e.g., '+10 to +20 points'>",
      "priorityRank": <number, 1 = highest priority>,
      "supportingDocuments": ["<list of documents client should gather>"]
    }
  ],
  "summary": "<2-3 sentence summary of the analysis and recommended approach>"
}

Only include items worth disputing. If no items are disputable, return an empty items array with a summary explaining why.`;
}

export function buildDisputeAnalysisUserPrompt(
  clientName: string,
  items: CreditReportItem[],
): string {
  const formattedItems = items.map((item) => ({
    id: item.id,
    bureau: item.bureau,
    itemType: item.itemType,
    creditorName: item.creditorName,
    accountNumber: item.accountNumber,
    accountType: item.accountType,
    balance: item.balance,
    creditLimit: item.creditLimit,
    paymentStatus: item.paymentStatus,
    dateOpened: item.dateOpened,
    dateReported: item.dateReported,
    remarks: item.remarks,
    isNegative: item.isNegative,
  }));

  return `Analyze the following credit report items for client "${clientName}" and identify all disputable items with recommended strategies.

CLIENT CREDIT REPORT ITEMS:
${JSON.stringify(formattedItems, null, 2)}

Analyze each item and return your recommendations as JSON.`;
}
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 11: Create Dispute Letter Prompt Templates

**File:** `src/lib/ai/prompts/dispute-letter.ts` (NEW)
**Action:** CREATE system and user prompt builders for dispute letter generation.

```typescript
import type { CreditReportItem } from "@/types";
import type { DisputeStrategy } from "@/types";

export function buildDisputeLetterSystemPrompt(): string {
  return `You are an expert credit repair letter writer working for a credit repair agency. Your job is to write unique, personalized dispute letters that comply with FCRA requirements.

CRITICAL RULES:
- Every letter MUST be unique — never produce identical text for different clients or different disputes
- Letters must be professional, specific, and evidence-based
- Include the specific reason for the dispute (factual error, unverifiable data, etc.)
- Reference the specific account, creditor, and bureau
- Request the specific remedy (investigation, deletion, correction)
- Include FCRA section references where appropriate:
  * Section 611(a) — right to dispute inaccurate information
  * Section 623 — data furnisher obligations
  * Section 605 — time limits on reporting negative information
  * Section 605B — identity theft provisions
- Adapt letter tone and structure to the dispute strategy:
  * Factual: firm, citing specific inaccuracies with evidence
  * Metro 2: technical, citing Metro 2 compliance standards
  * Goodwill: respectful, acknowledging the debt but requesting removal as a courtesy
  * Validation: requesting proof of debt under FDCPA Section 809(b)
  * Identity theft: urgent, referencing police report and FTC identity theft report
- Include a clear "demand" section stating what action the bureau should take
- The letter should be ready to print and mail — include placeholders for [CLIENT_ADDRESS] and [DATE] only

FORMAT: Return the complete letter text as plain text (not JSON). Start with the bureau address, then the body, then the client signature block.`;
}

export function buildDisputeLetterUserPrompt(
  clientName: string,
  bureau: string,
  strategy: DisputeStrategy,
  reason: string,
  creditItem: CreditReportItem,
  previousDisputeCount: number,
): string {
  const bureauAddresses: Record<string, string> = {
    equifax: "Equifax Information Services LLC\nP.O. Box 740256\nAtlanta, GA 30374-0256",
    experian: "Experian\nP.O. Box 4500\nAllen, TX 75013",
    transunion: "TransUnion LLC\nConsumer Dispute Center\nP.O. Box 2000\nChester, PA 19016",
  };

  return `Write a unique ${strategy} dispute letter for the following:

CLIENT NAME: ${clientName}
BUREAU: ${bureau}
BUREAU ADDRESS: ${bureauAddresses[bureau] ?? bureau}
DISPUTE STRATEGY: ${strategy}
DISPUTE REASON: ${reason}

ACCOUNT DETAILS:
- Creditor: ${creditItem.creditorName}
- Account Number (last digits): ${creditItem.accountNumber}
- Account Type: ${creditItem.accountType}
- Balance: $${creditItem.balance}
- Payment Status: ${creditItem.paymentStatus}
- Date Opened: ${creditItem.dateOpened}
- Date Last Reported: ${creditItem.dateReported}
- Remarks: ${creditItem.remarks}

${previousDisputeCount > 0 ? `NOTE: This client has had ${previousDisputeCount} previous dispute(s) on this item. This is an escalation — reference the prior dispute(s) and escalate the language appropriately.` : "This is the first dispute on this item."}

Write the complete letter now. Make it unique and specific to this client's situation.`;
}
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 12: Create Dispute Intelligence Agent

**File:** `src/lib/ai/dispute-agent.ts` (NEW)
**Action:** CREATE the core dispute agent with two main functions: `analyzeClientCreditItems` and `generateDisputeLetter`.

```typescript
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { disputes, disputeLetters, disputeRounds, creditReportItems } from "@/lib/db/schema";
import type { CreditReportItem, DisputeAnalysisResult, DisputeAnalysisItem } from "@/types";
import { getAnthropicClient } from "./client";
import { buildDisputeAnalysisSystemPrompt, buildDisputeAnalysisUserPrompt } from "./prompts/dispute-analysis";
import { buildDisputeLetterSystemPrompt, buildDisputeLetterUserPrompt } from "./prompts/dispute-letter";

/**
 * Analyze a client's credit report items and create disputes for disputable items.
 * Persists all AI output to the database immediately.
 */
export async function analyzeClientCreditItems(
  clientId: string,
  agencyId: string,
  roundId: string,
  clientName: string,
  items: CreditReportItem[],
): Promise<DisputeAnalysisResult> {
  const anthropic = getAnthropicClient();

  // Mark round as analyzing
  await db.update(disputeRounds)
    .set({ status: "analyzing", updatedAt: new Date() })
    .where(and(eq(disputeRounds.id, roundId), eq(disputeRounds.agencyId, agencyId)));

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: buildDisputeAnalysisSystemPrompt(),
    messages: [{ role: "user", content: buildDisputeAnalysisUserPrompt(clientName, items) }],
  });

  const content = response.content[0]?.type === "text" ? response.content[0].text : "";

  // Parse the JSON response
  let analysisResult: DisputeAnalysisResult;
  try {
    analysisResult = JSON.parse(content) as DisputeAnalysisResult;
  } catch {
    // If JSON parsing fails, mark round as draft and throw
    await db.update(disputeRounds)
      .set({ status: "draft", updatedAt: new Date() })
      .where(and(eq(disputeRounds.id, roundId), eq(disputeRounds.agencyId, agencyId)));
    throw new Error("AI returned invalid JSON for dispute analysis");
  }

  // Persist each analysis item as a dispute record
  for (const item of analysisResult.items) {
    await db.insert(disputes).values({
      roundId,
      clientId,
      agencyId,
      creditItemId: item.creditItemId,
      bureau: item.bureau,
      disputeStrategy: item.strategy,
      disputeReason: item.reason,
      estimatedRemovalProbability: item.removalProbability,
      estimatedScoreImpact: item.estimatedScoreImpact,
      status: "pending",
    });
  }

  // Mark round as analyzed
  await db.update(disputeRounds)
    .set({ status: "reviewed", analysisCompletedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(disputeRounds.id, roundId), eq(disputeRounds.agencyId, agencyId)));

  return analysisResult;
}

/**
 * Generate a unique dispute letter for a specific dispute.
 * Always persists the letter to the database before returning.
 */
export async function generateDisputeLetter(
  disputeId: string,
  agencyId: string,
  clientName: string,
  creditItem: CreditReportItem,
  bureau: string,
  strategy: string,
  reason: string,
  previousDisputeCount: number,
): Promise<{ id: string; content: string }> {
  const anthropic = getAnthropicClient();

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: buildDisputeLetterSystemPrompt(),
    messages: [{
      role: "user",
      content: buildDisputeLetterUserPrompt(
        clientName,
        bureau,
        strategy as any,
        reason,
        creditItem,
        previousDisputeCount,
      ),
    }],
  });

  const content = response.content[0]?.type === "text" ? response.content[0].text : "";

  // ALWAYS persist before returning
  const [letter] = await db.insert(disputeLetters).values({
    disputeId,
    agencyId,
    content,
    status: "pending_review",
    modelUsed: "claude-sonnet-4-6",
  }).returning();

  // Update dispute status
  await db.update(disputes)
    .set({ status: "letter_generated", updatedAt: new Date() })
    .where(and(eq(disputes.id, disputeId), eq(disputes.agencyId, agencyId)));

  return { id: letter.id, content: letter.content };
}
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 13: Add AI Rate Limiter

**File:** `src/lib/rate-limit.ts`
**Action:** ADD a new rate limiter specifically for AI endpoints (more restrictive).

```typescript
export const aiRateLimiter = createRateLimiter(10, 60_000); // 10 AI requests/min per IP
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 14: Create Credit Items API — GET + POST

**File:** `src/app/api/clients/[id]/credit-items/route.ts` (NEW)
**Action:** CREATE API route for listing and adding credit report items.

- GET: List all credit items for a client (scoped by agency)
- POST: Add one or more credit items (batch supported)

Follow the exact pattern from `src/app/api/profile/route.ts`:
1. Rate limit
2. Auth via `auth.getSession()`
3. Scope to agency via `agencies.ownerId === user.id`
4. Verify client belongs to agency
5. Business logic
6. Typed response

POST body validated with `creditItemSchema` or `creditItemBatchSchema` from validations.

**VALIDATE:**
```bash
curl -s http://localhost:3000/api/clients/test/credit-items | jq .
# Should return 401 Unauthorized
```

### Task 15: Create Credit Items API — PUT + DELETE

**File:** `src/app/api/clients/[id]/credit-items/[itemId]/route.ts` (NEW)
**Action:** CREATE API route for updating and deleting individual credit report items.

- PUT: Update a credit item (partial update supported)
- DELETE: Delete a credit item (must verify it belongs to the agency's client)

Both must scope by agencyId from session — never trust client-supplied agencyId.

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 16: Create Disputes API — GET + POST (Dispute Rounds)

**File:** `src/app/api/clients/[id]/disputes/route.ts` (NEW)
**Action:** CREATE API route for listing and creating dispute rounds.

- GET: List all dispute rounds for a client (with dispute counts)
- POST: Create a new dispute round (auto-calculates round number)

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 17: Create Dispute Round Detail API — GET

**File:** `src/app/api/clients/[id]/disputes/[roundId]/route.ts` (NEW)
**Action:** CREATE API route for getting dispute round detail with all disputes and letters.

- GET: Return the round with all disputes, each dispute with its credit item and letters

Use Drizzle's `with` for eager loading:
```typescript
const round = await db.query.disputeRounds.findFirst({
  where: and(eq(disputeRounds.id, roundId), eq(disputeRounds.agencyId, agency.id)),
  with: {
    disputes: {
      with: {
        creditItem: true,
        letters: true,
      },
    },
  },
});
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 18: Create AI Analysis Trigger API — POST

**File:** `src/app/api/clients/[id]/disputes/[roundId]/analyze/route.ts` (NEW)
**Action:** CREATE API route that triggers the Dispute Intelligence Agent.

- POST: Triggers `analyzeClientCreditItems()` from `dispute-agent.ts`
- Uses `aiRateLimiter` (stricter rate limit)
- Fetches all credit items for the client
- Calls the AI agent
- Returns the analysis result (which has already been persisted)
- After analysis, generates letters for each dispute item

This is the key endpoint that connects the AI layer to the dispute workflow. It:
1. Rate limits (AI limiter)
2. Authenticates
3. Scopes to agency
4. Verifies client + round belong to agency
5. Fetches credit items
6. Calls `analyzeClientCreditItems()`
7. For each dispute created, calls `generateDisputeLetter()`
8. Returns full analysis result with letter IDs

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 19: Create Letter Approval API — PUT

**File:** `src/app/api/clients/[id]/disputes/[roundId]/letters/[letterId]/route.ts` (NEW)
**Action:** CREATE API route for approving or rejecting a dispute letter.

- PUT: Accept `{ action: "approve" | "reject", rejectionReason?: string }`
- On approve: set letter status to "approved", set reviewedBy to user.id, set reviewedAt
- On reject: set letter status to "rejected", store rejectionReason
- Validate with `disputeLetterApprovalSchema`

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 20: Create Letter Regenerate API — POST

**File:** `src/app/api/clients/[id]/disputes/[roundId]/letters/[letterId]/regenerate/route.ts` (NEW)
**Action:** CREATE API route to regenerate a dispute letter.

- POST: Mark the current letter as "superseded", then generate a new letter for the same dispute
- Calls `generateDisputeLetter()` which creates a new row (never overwrites)
- Returns the new letter

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 21: Create Agency Dispute Dashboard API — GET

**File:** `src/app/api/disputes/dashboard/route.ts` (NEW)
**Action:** CREATE API route for agency-wide dispute statistics.

- GET: Returns aggregate stats scoped to the agency:
  - Total active disputes
  - Disputes by status (pending, investigating, resolved)
  - Disputes approaching deadline (within 7 days)
  - Success rate (resolved_deleted / total_resolved)
  - Recent dispute activity (last 10 disputes with client names)

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 22: Generate Drizzle Migration

**Action:** Generate and apply the database migration for all new tables.

```bash
npx drizzle-kit generate
```

**VALIDATE:**
```bash
ls drizzle/ | tail -5
# Should show a new migration file
```

### Task 23: Create Credit Report Items Page

**File:** `src/app/(dashboard)/clients/[id]/credit-report/page.tsx` (NEW)
**Action:** CREATE the credit report items page for a client.

This page shows:
- Header with client name and "Add Items" button
- Table of all credit report items grouped by bureau (Equifax, Experian, TransUnion)
- Each row shows: creditor name, account type, balance, payment status, negative flag
- "Add Items" opens a form (either inline or sheet/dialog)
- Items can be edited or deleted
- "Start Dispute Round" button that navigates to the disputes flow

Use existing dashboard layout patterns. Use `"use client"` directive. Use the `use-credit-items` hook for data fetching.

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 24: Create Credit Item Form Component

**File:** `src/components/disputes/credit-item-form.tsx` (NEW)
**Action:** CREATE the form component for adding/editing credit report items.

- Uses React Hook Form + Zod resolver with `creditItemSchema`
- Fields: bureau (select), item type (select), creditor name, account number, account type, balance, credit limit, payment status, dates, remarks, is negative (checkbox)
- Submit calls POST /api/clients/[id]/credit-items
- Toast feedback on success/error

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 25: Create Credit Items Table Component

**File:** `src/components/disputes/credit-items-table.tsx` (NEW)
**Action:** CREATE the table component showing credit report items.

- Columns: Bureau, Creditor, Type, Balance, Status, Negative, Actions
- Bureau column uses color-coded badges (EQ=blue, EX=green, TU=red)
- Negative items highlighted with red text or background
- Actions: Edit, Delete
- Sortable by bureau, creditor name

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 26: Create Client Disputes Page

**File:** `src/app/(dashboard)/clients/[id]/disputes/page.tsx` (NEW)
**Action:** CREATE the dispute rounds list page for a client.

- Shows all dispute rounds for the client
- Each round displayed as a card with: round number, status, date created, number of disputes, number of approved letters
- "New Dispute Round" button to create a new round (POST /api/clients/[id]/disputes)
- Click on a round navigates to the round detail page

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 27: Create Dispute Round Detail Page

**File:** `src/app/(dashboard)/clients/[id]/disputes/[roundId]/page.tsx` (NEW)
**Action:** CREATE the dispute round detail page — the core AI interaction page.

This page is the heart of the dispute workflow:
1. **Header:** Round number, status, client name
2. **"Run AI Analysis" button:** Triggers POST /api/clients/[id]/disputes/[roundId]/analyze
   - Shows loading state while AI is processing
   - On completion, displays the analysis results
3. **Analysis Results:** List of dispute cards, each showing:
   - Credit item details (creditor, bureau, balance, status)
   - AI-recommended strategy with reasoning
   - Estimated removal probability (color-coded badge)
   - Estimated score impact
   - Supporting documents checklist
4. **Letter Preview Section:** For each dispute with a generated letter:
   - Full letter text in a scrollable container
   - "Approve" button (green) — approves the letter
   - "Reject" button (red) — opens rejection reason input
   - "Regenerate" button — creates a new letter
   - Status badge showing current letter state
5. **Round Summary:** Count of approved/pending/rejected letters

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 28: Create Dispute Status Badge Component

**File:** `src/components/disputes/dispute-status-badge.tsx` (NEW)
**Action:** CREATE a reusable status badge for disputes and letters.

```typescript
// Maps dispute statuses and letter statuses to badge variants
// pending → yellow, letter_generated → blue, approved → green,
// sent → purple, investigating → orange, resolved_deleted → green,
// resolved_verified → red, pending_review → yellow, rejected → red, superseded → gray
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 29: Create Dispute Letter Preview Component

**File:** `src/components/disputes/dispute-letter-preview.tsx` (NEW)
**Action:** CREATE the letter preview component with approve/reject/regenerate actions.

- Displays letter content in a monospace/serif font for "letter" feel
- Approve button with confirmation dialog
- Reject button that expands to show rejection reason textarea
- Regenerate button with loading state
- Shows reviewer name and review date if already reviewed
- Status badge

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 30: Create Dispute Analysis Card Component

**File:** `src/components/disputes/dispute-analysis-card.tsx` (NEW)
**Action:** CREATE a card component showing AI analysis for one disputable item.

- Shows credit item details
- Strategy badge (factual=blue, metro2=purple, goodwill=green, validation=orange, identity_theft=red)
- Removal probability badge
- Estimated score impact
- AI reasoning text
- Supporting documents as a checklist

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 31: Create Agency-Wide Disputes Dashboard Page

**File:** `src/app/(dashboard)/disputes/page.tsx` (NEW)
**Action:** CREATE the agency-wide dispute dashboard.

- Stats cards at top: Total Active Disputes, Approaching Deadline, Success Rate, Letters Pending Review
- Table of recent dispute activity across all clients
- Filter by status
- Click on a row navigates to the specific client's dispute round

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 32: Create Hooks — use-credit-items

**File:** `src/hooks/use-credit-items.ts` (NEW)
**Action:** CREATE a hook for fetching and mutating credit items.

```typescript
// Pattern: fetch with useCallback, return { items, loading, error, addItem, addItems, updateItem, deleteItem, refresh }
// All mutations call the API and then refresh the list
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 33: Create Hooks — use-disputes

**File:** `src/hooks/use-disputes.ts` (NEW)
**Action:** CREATE a hook for fetching and mutating dispute rounds and disputes.

```typescript
// Pattern: fetch with useCallback, return { rounds, loading, error, createRound, runAnalysis, approveLetter, rejectLetter, regenerateLetter, refresh }
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 34: Create Hooks — use-dispute-dashboard

**File:** `src/hooks/use-dispute-dashboard.ts` (NEW)
**Action:** CREATE a hook for fetching agency-wide dispute dashboard data.

```typescript
// Pattern: fetch from /api/disputes/dashboard, return { stats, recentActivity, loading, error, refresh }
```

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 35: Add Disputes Nav Link to Sidebar

**File:** `src/components/dashboard/sidebar.tsx` (MODIFY — if exists from Phase 1)
**Action:** ADD a "Disputes" nav link to the sidebar navigation, between "Clients" and "Settings".

Icon: `Scale` or `FileText` from lucide-react.

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 36: Add Dispute Tabs to Client Detail Page

**File:** `src/app/(dashboard)/clients/[id]/page.tsx` (MODIFY — if exists from Phase 1)
**Action:** ADD navigation tabs or links to the client detail page: "Overview" (current), "Credit Report", "Disputes".

- "Credit Report" links to `/clients/[id]/credit-report`
- "Disputes" links to `/clients/[id]/disputes`

**VALIDATE:**
```bash
npx tsc --noEmit 2>&1 | head -20
```

### Task 37: Write Validation Schema Tests

**File:** `src/lib/__tests__/dispute-validations.test.ts` (NEW)
**Action:** CREATE unit tests for all dispute-related Zod schemas.

Test cases:
- `creditItemSchema`: valid item, missing required fields, invalid bureau, invalid payment status
- `creditItemBatchSchema`: valid batch, empty batch, too many items
- `disputeLetterApprovalSchema`: valid approve, valid reject, reject without reason
- `disputeStatusUpdateSchema`: valid status transitions

**VALIDATE:**
```bash
npx vitest run src/lib/__tests__/dispute-validations.test.ts
```

### Task 38: Write AI Agent Unit Tests (Mocked)

**File:** `src/lib/__tests__/dispute-agent.test.ts` (NEW)
**Action:** CREATE unit tests for the dispute agent functions using mocked Claude responses.

Test cases:
- `analyzeClientCreditItems`: mock Claude response, verify disputes are created in DB shape
- `generateDisputeLetter`: mock Claude response, verify letter is persisted
- Handle malformed Claude response gracefully (JSON parse error)
- Verify round status transitions (draft -> analyzing -> reviewed)

Use `vi.mock("@anthropic-ai/sdk")` to mock the Anthropic client.

**VALIDATE:**
```bash
npx vitest run src/lib/__tests__/dispute-agent.test.ts
```

### Task 39: Write E2E Test Script

**File:** `tests/e2e/dispute-workflow.sh` (NEW)
**Action:** CREATE an E2E test script that exercises the dispute workflow.

Test flow:
1. Add credit items to a client (POST /api/clients/[id]/credit-items)
2. Create a dispute round (POST /api/clients/[id]/disputes)
3. Run AI analysis (POST /api/clients/[id]/disputes/[roundId]/analyze)
4. Verify disputes were created (GET /api/clients/[id]/disputes/[roundId])
5. Approve a letter (PUT /api/clients/[id]/disputes/[roundId]/letters/[letterId])
6. Verify letter status changed

Note: Requires ANTHROPIC_API_KEY to be set for step 3. If not set, skip AI steps and test CRUD only.

**VALIDATE:**
```bash
bash tests/e2e/dispute-workflow.sh
```

### Task 40: Final TypeScript + Lint Validation

**Action:** Run full type check and lint.

**VALIDATE:**
```bash
npx tsc --noEmit && npm run lint && echo "ALL CHECKS PASS"
```

---

## TESTING STRATEGY

### Unit Tests
- Zod validation schemas for credit items, dispute creation, letter approval
- AI agent functions with mocked Claude responses (never hit real API in tests)
- Prompt template builders (verify they produce valid strings with injected data)

### Integration Tests
- API routes: test auth, agency scoping, CRUD operations for credit items and disputes
- Verify multi-tenant isolation (agency A cannot see agency B's disputes)

### E2E Tests
- Full dispute workflow: add items -> create round -> analyze -> review letters -> approve
- Tests run via shell script matching existing `tests/e2e/` pattern

### Manual Testing
- Verify AI analysis produces reasonable dispute strategies for sample credit items
- Verify generated letters are unique per client (FCRA compliance)
- Verify letter approval flow works end-to-end

---

## VALIDATION COMMANDS

### Level 1: TypeScript compiles
```bash
npx tsc --noEmit
```

### Level 2: Lint passes
```bash
npm run lint
```

### Level 3: Unit tests pass
```bash
npx vitest run src/lib/__tests__/dispute-validations.test.ts
npx vitest run src/lib/__tests__/dispute-agent.test.ts
```

### Level 4: Migration generates
```bash
npx drizzle-kit generate
```

### Level 5: Build succeeds
```bash
npm run build
```

---

## ACCEPTANCE CRITERIA

1. **Credit report items can be added, viewed, updated, and deleted** for any client, scoped by agency
2. **Dispute rounds can be created** with auto-incrementing round numbers
3. **AI analysis produces ranked disputable items** with strategies, reasons, and estimated impact
4. **Unique dispute letters are generated** for each dispute — no two letters identical
5. **Letters require agency approval** — no auto-send capability exists
6. **Letter approval/rejection/regeneration** works correctly with proper status transitions
7. **Agency-wide dispute dashboard** shows aggregate stats and recent activity
8. **FCRA investigation deadlines** are tracked (30/45 days from sent date)
9. **Multi-tenant isolation** — agency A cannot see or modify agency B's disputes
10. **All AI outputs are persisted** to the database before being returned to the caller
11. **TypeScript compiles** with zero errors
12. **Lint passes** with zero errors
13. **All unit tests pass**

---

## COMPLETION CHECKLIST

- [ ] `creditReportItems` table added to schema with indexes and relations
- [ ] `disputeRounds` table added to schema with indexes and relations
- [ ] `disputes` table added to schema with indexes and relations
- [ ] `disputeLetters` table added to schema with indexes and relations
- [ ] All relations updated (agencies, clients include new tables)
- [ ] Types added for all new tables + domain enums
- [ ] Zod schemas added for credit items, disputes, letter approval
- [ ] `@anthropic-ai/sdk` installed
- [ ] AI client singleton created at `src/lib/ai/client.ts`
- [ ] Dispute analysis prompts created
- [ ] Dispute letter prompts created
- [ ] Dispute agent created with `analyzeClientCreditItems` + `generateDisputeLetter`
- [ ] AI rate limiter added
- [ ] Credit items CRUD API routes (GET, POST, PUT, DELETE)
- [ ] Dispute rounds API routes (GET, POST)
- [ ] Dispute round detail API route (GET with eager loading)
- [ ] AI analysis trigger API route (POST)
- [ ] Letter approval API route (PUT)
- [ ] Letter regeneration API route (POST)
- [ ] Dispute dashboard API route (GET)
- [ ] Drizzle migration generated
- [ ] Credit report items page created
- [ ] Credit item form component created
- [ ] Credit items table component created
- [ ] Client disputes page created
- [ ] Dispute round detail page created (core AI interaction page)
- [ ] Dispute status badge component created
- [ ] Dispute letter preview component created
- [ ] Dispute analysis card component created
- [ ] Agency-wide disputes dashboard page created
- [ ] `use-credit-items` hook created
- [ ] `use-disputes` hook created
- [ ] `use-dispute-dashboard` hook created
- [ ] Sidebar updated with Disputes nav link
- [ ] Client detail page updated with Credit Report / Disputes tabs
- [ ] Validation schema tests written and passing
- [ ] AI agent tests written and passing (mocked)
- [ ] E2E test script written
- [ ] `npx tsc --noEmit` passes
- [ ] `npm run lint` passes
- [ ] `npm run build` succeeds

---

## NOTES

### Key Design Decisions

1. **No PDF parsing in Phase 2.** Credit report items are entered manually or via structured JSON batch import. PDF parsing (OCR + NLP) is a significant effort best handled in a later phase or via a third-party service integration.

2. **Letters stored as new rows, never overwritten.** When a letter is regenerated, the old letter is marked "superseded" and a new row is created. This preserves a full audit trail (compliance requirement).

3. **Analysis + letter generation in one API call.** The `/analyze` endpoint runs analysis AND generates letters for each dispute item. This simplifies the workflow — one button press produces a complete dispute round ready for review.

4. **Text columns for monetary values.** Balance and credit limit are stored as text to avoid floating-point precision issues. Parse to numbers only in the UI display layer.

5. **String enums in DB.** Using text columns with TypeScript union types rather than Drizzle's `pgEnum`. This matches the existing Phase 1 pattern (see `status` columns in agencies, clients, contracts).

### Risks

1. **Claude response format reliability.** Claude may not always return perfectly valid JSON for the analysis step. Mitigation: wrap JSON parse in try/catch, fall back gracefully, allow retry.

2. **API cost.** Each dispute analysis + letter generation cycle makes multiple Claude API calls. Mitigation: AI rate limiter (10 req/min), and the analysis endpoint handles all items in one call to minimize requests.

3. **Letter uniqueness enforcement.** FCRA requires no identical letters across clients. Mitigation: the prompt explicitly instructs Claude to make each letter unique; include client name, specific account details, and random elements. Consider a post-generation similarity check in a future phase.

4. **Phase 1 dependency.** This plan assumes Phase 1 is complete (agencies, clients, contracts schema and API routes exist). If Phase 1 is still in progress, the schema additions should be coordinated.

### Confidence Score: 8/10

High confidence that this plan covers the full dispute intelligence workflow. The -2 is for:
- Claude response format reliability (may need iteration on prompts)
- UI complexity of the dispute round detail page (the most complex page in the app so far)
