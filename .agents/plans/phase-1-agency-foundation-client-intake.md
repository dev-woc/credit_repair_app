# Feature: Phase 1 — Agency Foundation + Client Intake

The following plan should be complete, but it's important that you validate documentation and codebase patterns and task sanity before you start implementing.

Pay special attention to naming of existing utils, types, and models. Import from the right files.

---

## Feature Description

Establish the full ScoreOS platform backbone from scratch, built on top of the existing Next.js 15 / Neon Auth / Drizzle infrastructure. This phase replaces the link-in-bio schema and UI with a multi-tenant agency platform: agencies register, onboard clients with CROA-compliant contracts, and view/manage their client roster from an agency dashboard. This is the foundation every subsequent agent module will build on.

## User Story

**Agency Owner:**
As an agency owner, I want to sign up, create my agency, and onboard my first client in under 10 minutes — with a CROA-compliant contract generated automatically — so I can run a compliant operation without a lawyer reviewing every agreement.

**Agency Analyst:**
As an analyst, I want to view my agency's client list and open any client's profile to see their intake details and contract status, so I always know where each client stands.

## Problem Statement

The existing codebase is a link-in-bio builder. ScoreOS requires a multi-tenant agency platform with CROA-compliant client intake, a Client Intelligence Record schema, role-based team structure, and a dashboard capable of scaling to 500+ clients per agency.

## Solution Statement

Replace the link-in-bio schema with ScoreOS tables (agencies, team_members, clients, client_contracts). Rebuild the auth onboarding flow to create an agency on first signup. Build a sidebar-navigated agency dashboard with a client list page and a client intake form that auto-generates a CROA-compliant contract template.

## Feature Metadata

**Feature Type**: New Capability (greenfield rebuild on existing infrastructure)
**Estimated Complexity**: High
**Primary Systems Affected**: Database schema, auth flow, dashboard layout, client management API
**Dependencies**: Neon Auth (already integrated), Drizzle ORM (already integrated), shadcn/ui (already integrated), Zod (already integrated)

---

## CONTEXT REFERENCES

### Relevant Codebase Files — IMPORTANT: YOU MUST READ THESE FILES BEFORE IMPLEMENTING!

- `src/lib/db/schema.ts` — Full file. This is the schema being replaced. Follow all Drizzle patterns (pgTable, uuid, text, timestamp, relations, indexes).
- `src/app/api/profile/route.ts` — Full file. Mirror this exact pattern for all new API routes: rate limit → auth → business logic → typed response.
- `src/app/(dashboard)/editor/page.tsx` — Full file. "use client" page pattern, loading/error states, toast feedback, responsive layout.
- `src/middleware.ts` — Full file. Cookie-based session check pattern. Update `config.matcher` for new protected routes.
- `src/lib/validations.ts` — Full file. All new Zod schemas go here. Follow `.safeParse()` + `.refine()` patterns.
- `src/types/index.ts` — Full file. Replace link-in-bio types with ScoreOS types. Use `InferSelectModel` from drizzle-orm.
- `src/lib/auth/server.ts` — auth server instance. `auth.getSession()` returns `{ data: { user: { id, email, name } } }`.
- `drizzle.config.ts` — Schema path is `./src/lib/db/schema.ts`, migrations out to `./drizzle`.
- `src/app/(auth)/signup/page.tsx` — Auth page pattern. Add agency name field here.
- `biome.json` — Linter config. Run `npm run lint:fix` before validating.

### New Files to Create

**Schema & DB:**
- `src/lib/db/schema.ts` — REPLACE entirely with ScoreOS tables

**Types:**
- `src/types/index.ts` — REPLACE with ScoreOS types (Agency, TeamMember, Client, ClientContract)

**Validations:**
- `src/lib/validations.ts` — ADD agencySchema, clientIntakeSchema, keep slugSchema pattern for agency slug

**API Routes:**
- `src/app/api/agencies/route.ts` — POST (create agency on signup)
- `src/app/api/agencies/[id]/route.ts` — GET (agency detail + team members)
- `src/app/api/clients/route.ts` — GET (list) + POST (create client + contract)
- `src/app/api/clients/[id]/route.ts` — GET (client detail) + PUT (update client)

**Dashboard Layout:**
- `src/app/(dashboard)/layout.tsx` — REPLACE with sidebar layout (nav: Clients, Dashboard, Settings)

**Dashboard Pages:**
- `src/app/(dashboard)/dashboard/page.tsx` — Agency overview (client count, recent activity)
- `src/app/(dashboard)/clients/page.tsx` — Client list table
- `src/app/(dashboard)/clients/new/page.tsx` — Client intake form
- `src/app/(dashboard)/clients/[id]/page.tsx` — Client detail view

**Components:**
- `src/components/dashboard/sidebar.tsx` — Agency sidebar nav
- `src/components/dashboard/client-table.tsx` — Sortable/searchable client list
- `src/components/dashboard/stats-card.tsx` — Summary stat card (client count, active, etc.)
- `src/components/clients/intake-form.tsx` — New client intake form
- `src/components/clients/contract-preview.tsx` — CROA contract text display + sign action
- `src/components/clients/client-status-badge.tsx` — Status pill (active/inactive/graduated)

**Hooks:**
- `src/hooks/use-agency.ts` — Fetch current agency + team for authenticated user
- `src/hooks/use-clients.ts` — Fetch + mutate clients list for agency

**Lib:**
- `src/lib/contract-templates.ts` — CROA-compliant contract text generator (template function, no AI in Phase 1)

**Tests:**
- `src/lib/__tests__/validations.test.ts` — ADD tests for agencySchema and clientIntakeSchema
- `tests/e2e/agency-signup.sh` — E2E: agency signup flow
- `tests/e2e/client-intake.sh` — E2E: onboard a new client

**Files to DELETE (link-in-bio specific, no longer needed):**
- `src/app/(dashboard)/editor/page.tsx`
- `src/app/api/profile/route.ts`
- `src/app/api/links/route.ts`
- `src/app/api/links/[id]/route.ts`
- `src/app/api/links/reorder/route.ts`
- `src/app/api/slug/check/route.ts`
- `src/components/editor/` (entire directory)
- `src/components/preview/` (entire directory)
- `src/components/themes/` (entire directory)
- `src/hooks/use-profile.ts`

### Relevant Documentation — YOU SHOULD READ THESE BEFORE IMPLEMENTING!

- [Drizzle ORM PostgreSQL docs](https://orm.drizzle.team/docs/get-started-postgresql)
  - Section: Table declarations, indexes, relations
  - Why: Schema uses pgTable, uuid, text, timestamp, index, uniqueIndex, relations
- [Drizzle Kit migrations](https://orm.drizzle.team/kit-docs/commands)
  - Section: `drizzle-kit generate`, `drizzle-kit migrate`
  - Why: After schema changes, run `npx drizzle-kit generate` then `npx drizzle-kit migrate`
- [Neon Auth Next.js docs](https://neon.tech/docs/guides/neon-auth)
  - Section: `auth.getSession()` usage in server components and API routes
  - Why: All API routes use `auth.getSession()` to get `user.id`
- [shadcn/ui Table component](https://ui.shadcn.com/docs/components/table)
  - Section: Installation + usage
  - Why: Client list uses shadcn Table — install with `npx shadcn@latest add table`
- [shadcn/ui Form component](https://ui.shadcn.com/docs/components/form)
  - Section: React Hook Form + Zod integration
  - Why: Client intake form uses shadcn Form — install with `npx shadcn@latest add form`
- [shadcn/ui Badge component](https://ui.shadcn.com/docs/components/badge)
  - Why: Client status badges — install with `npx shadcn@latest add badge`
- [shadcn/ui Sheet component](https://ui.shadcn.com/docs/components/sheet)
  - Why: Mobile sidebar — install with `npx shadcn@latest add sheet`
- [CROA full text (15 U.S.C. § 1679)](https://www.ftc.gov/legal-library/browse/statutes/credit-repair-organizations-act)
  - Why: Contract template must include all required CROA disclosures: 3-day cancellation right, prohibited claims language, services description

### Patterns to Follow

**Naming Conventions:**
- Files: kebab-case (`client-table.tsx`, `use-agency.ts`)
- Components: PascalCase (`ClientTable`, `IntakeForm`)
- DB columns: snake_case (`agency_id`, `signed_at`, `first_name`)
- TypeScript vars/props: camelCase (`agencyId`, `signedAt`, `firstName`)
- API routes: `/api/[resource]/[id]/route.ts` — mirrors Next.js file-based routing

**API Route Pattern** (mirror `src/app/api/profile/route.ts`):
```typescript
export async function GET(request: NextRequest) {
  // 1. Rate limit
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = apiRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  // 2. Auth
  const { data } = await auth.getSession();
  const user = data?.user;
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // 3. Scope to agency (all queries filter by agency_id)
  const agency = await db.query.agencies.findFirst({
    where: eq(agencies.ownerId, user.id),
  });
  if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

  // 4. Business logic
  // ...

  // 5. Typed response
  return NextResponse.json({ clients });
}
```

**Drizzle Query Patterns** (mirror schema.ts + profile/route.ts):
```typescript
// Find one
await db.query.clients.findFirst({ where: eq(clients.id, id) });

// Find many with relation
await db.query.clients.findMany({
  where: eq(clients.agencyId, agency.id),
  orderBy: [desc(clients.createdAt)],
});

// Insert returning
const [client] = await db.insert(clients).values({ ... }).returning();

// Update
await db.update(clients).set({ status: "inactive", updatedAt: new Date() })
  .where(and(eq(clients.id, id), eq(clients.agencyId, agency.id)));
```

**Zod Validation Pattern** (mirror validations.ts):
```typescript
export const clientIntakeSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  email: z.string().email("Must be a valid email"),
  phone: z.string().regex(/^\+?[\d\s\-().]{10,20}$/, "Invalid phone number").optional(),
  goals: z.array(z.enum(["mortgage", "auto_loan", "credit_card", "general"])).min(1),
});
```

**Client Component Pattern** (mirror editor/page.tsx):
- `"use client"` at top for interactive components
- Loading state with `<Loader2 className="animate-spin" />`
- Error state with `<p className="text-destructive">`
- `toast.success()` / `toast.error()` for feedback
- `useCallback` for handlers passed as props

**Multi-Tenant Scoping:**
Every DB query that reads or writes client data MUST include `where: eq(clients.agencyId, agency.id)` — never trust client-supplied agency IDs. Derive agency from the authenticated user's session.

---

## IMPLEMENTATION PLAN

### Phase 1: Schema + Types Foundation

Drop the link-in-bio schema. Establish the ScoreOS multi-tenant schema and TypeScript types before any UI work.

**Tasks:**
- Replace `src/lib/db/schema.ts` with ScoreOS tables
- Replace `src/types/index.ts` with ScoreOS types
- Add ScoreOS Zod schemas to `src/lib/validations.ts`
- Generate and run Drizzle migration
- Install new shadcn/ui components needed

### Phase 2: Agency Onboarding

Modify the existing auth signup to create an agency. Every authenticated user becomes an agency owner.

**Tasks:**
- Update signup page to collect agency name
- Create `POST /api/agencies` route
- Update auth signup flow to POST to `/api/agencies` after user creation
- Create `use-agency.ts` hook
- Update middleware protected routes

### Phase 3: Dashboard Layout

Replace the editor layout with a ScoreOS agency dashboard with persistent sidebar navigation.

**Tasks:**
- Replace `src/app/(dashboard)/layout.tsx` with sidebar layout
- Create sidebar component with nav links
- Create dashboard home page (`/dashboard`) with stat cards
- Delete all link-in-bio specific files

### Phase 4: Client Management

Build the client list and client intake flow.

**Tasks:**
- Create `GET /api/clients` and `POST /api/clients` routes
- Create `GET /api/clients/[id]` and `PUT /api/clients/[id]` routes
- Create clients list page with table and search
- Create client intake form page
- Create client detail page
- Build CROA contract template generator
- Add contract preview + sign action

### Phase 5: Testing & Validation

Unit tests for new schemas and E2E tests for core flows.

**Tasks:**
- Add Vitest unit tests for agencySchema and clientIntakeSchema
- Add E2E shell scripts for agency signup and client intake
- Run full validation suite

---

## STEP-BY-STEP TASKS

IMPORTANT: Execute every task in order, top to bottom. Each task is atomic and independently testable.

---

### TASK 1: Install required shadcn/ui components

- **IMPLEMENT**: Add Table, Form, Badge, Sheet components from shadcn/ui
- **GOTCHA**: Form component requires `react-hook-form` and `@hookform/resolvers` — shadcn will install them automatically
- **VALIDATE**: `npx shadcn@latest add table form badge sheet select --yes`

---

### TASK 2: REPLACE `src/lib/db/schema.ts`

- **IMPLEMENT**: Replace entirely with ScoreOS schema. Four tables: `agencies`, `team_members`, `clients`, `client_contracts`.
- **PATTERN**: Follow existing patterns exactly — `pgTable`, `uuid().defaultRandom().primaryKey()`, `timestamp({ withTimezone: true }).defaultNow().notNull()`, `references(() => X.id, { onDelete: "cascade" })`, `index()` / `uniqueIndex()`
- **IMPORTS**: `import { relations } from "drizzle-orm"; import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";`

```typescript
import { relations } from "drizzle-orm";
import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const agencies = pgTable(
  "agencies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: text("owner_id").notNull().unique(), // Neon Auth user_id
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(), // e.g. "jordan-credit-solutions"
    plan: text("plan").notNull().default("starter"), // starter | growth | scale
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("idx_agencies_slug").on(table.slug),
    uniqueIndex("idx_agencies_owner_id").on(table.ownerId),
  ],
);

export const teamMembers = pgTable(
  "team_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(), // Neon Auth user_id
    role: text("role").notNull().default("analyst"), // owner | manager | analyst | viewer
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_team_members_agency_id").on(table.agencyId),
    index("idx_team_members_user_id").on(table.userId),
    uniqueIndex("idx_team_members_agency_user").on(table.agencyId, table.userId),
  ],
);

export const clients = pgTable(
  "clients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull().default(""),
    goals: text("goals").notNull().default("general"), // comma-separated: mortgage,auto_loan,credit_card,general
    status: text("status").notNull().default("active"), // active | inactive | graduated
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_clients_agency_id").on(table.agencyId),
    index("idx_clients_status").on(table.status),
    index("idx_clients_created_at").on(table.createdAt),
  ],
);

export const clientContracts = pgTable(
  "client_contracts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientId: uuid("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }).unique(),
    agencyId: uuid("agency_id").notNull().references(() => agencies.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("pending_signature"), // pending_signature | signed | cancelled
    contractText: text("contract_text").notNull(), // Full CROA-compliant contract text at time of generation
    signedAt: timestamp("signed_at", { withTimezone: true }),
    cancellationDeadline: timestamp("cancellation_deadline", { withTimezone: true }), // signedAt + 3 business days
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_contracts_agency_id").on(table.agencyId),
    index("idx_contracts_client_id").on(table.clientId),
    index("idx_contracts_status").on(table.status),
  ],
);

// Relations
export const agenciesRelations = relations(agencies, ({ many }) => ({
  teamMembers: many(teamMembers),
  clients: many(clients),
  contracts: many(clientContracts),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
  agency: one(agencies, { fields: [teamMembers.agencyId], references: [agencies.id] }),
}));

export const clientsRelations = relations(clients, ({ one }) => ({
  agency: one(agencies, { fields: [clients.agencyId], references: [agencies.id] }),
  contract: one(clientContracts, { fields: [clients.id], references: [clientContracts.clientId] }),
}));

export const clientContractsRelations = relations(clientContracts, ({ one }) => ({
  client: one(clients, { fields: [clientContracts.clientId], references: [clients.id] }),
  agency: one(agencies, { fields: [clientContracts.agencyId], references: [agencies.id] }),
}));
```

- **VALIDATE**: `npx tsc --noEmit` — no TypeScript errors

---

### TASK 3: REPLACE `src/types/index.ts`

- **IMPLEMENT**: Replace link-in-bio types with ScoreOS types. Infer from Drizzle schema using `InferSelectModel`.
- **PATTERN**: Mirror existing pattern — `export type X = InferSelectModel<typeof xTable>`

```typescript
import type { InferSelectModel } from "drizzle-orm";
import type { agencies, clientContracts, clients, teamMembers } from "@/lib/db/schema";

export type Agency = InferSelectModel<typeof agencies>;
export type TeamMember = InferSelectModel<typeof teamMembers>;
export type Client = InferSelectModel<typeof clients>;
export type ClientContract = InferSelectModel<typeof clientContracts>;

export type AgencyPlan = "starter" | "growth" | "scale";
export type TeamMemberRole = "owner" | "manager" | "analyst" | "viewer";
export type ClientStatus = "active" | "inactive" | "graduated";
export type ContractStatus = "pending_signature" | "signed" | "cancelled";
export type ClientGoal = "mortgage" | "auto_loan" | "credit_card" | "general";

export interface ClientWithContract extends Client {
  contract: ClientContract | null;
}

export interface AgencyWithStats extends Agency {
  totalClients: number;
  activeClients: number;
  graduatedClients: number;
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 4: UPDATE `src/lib/validations.ts`

- **IMPLEMENT**: Remove link-in-bio schemas (profileSchema, linkItemSchema, reorderSchema). Keep slugSchema pattern. Add agencySchema, agencySlugSchema, clientIntakeSchema, contractSignSchema.
- **PATTERN**: Mirror existing Zod patterns — `.min()`, `.max()`, `.regex()`, `.refine()`, `.enum()`

```typescript
import { z } from "zod";

// Agency slug — used for agency URL identifier
export const RESERVED_SLUGS = [
  "login", "signup", "dashboard", "clients", "settings", "api",
  "admin", "about", "help", "support", "terms", "privacy", "auth",
];

export const agencySlugSchema = z
  .string()
  .min(3, "Slug must be at least 3 characters")
  .max(40, "Slug must be at most 40 characters")
  .regex(
    /^[a-z0-9][a-z0-9-]*[a-z0-9]$/,
    "Slug must be lowercase alphanumeric with hyphens",
  )
  .refine((val) => !RESERVED_SLUGS.includes(val), "This slug is reserved");

export const agencySchema = z.object({
  name: z.string().min(2, "Agency name must be at least 2 characters").max(100),
  slug: agencySlugSchema,
});

export const clientIntakeSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(50),
  lastName: z.string().min(1, "Last name is required").max(50),
  email: z.string().email("Must be a valid email"),
  phone: z
    .string()
    .regex(/^\+?[\d\s\-(). ]{7,20}$/, "Invalid phone number")
    .optional()
    .or(z.literal("")),
  goals: z
    .array(z.enum(["mortgage", "auto_loan", "credit_card", "general"]))
    .min(1, "At least one goal is required"),
  notes: z.string().max(500).optional().or(z.literal("")),
});

export const clientUpdateSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  status: z.enum(["active", "inactive", "graduated"]).optional(),
  notes: z.string().max(500).optional(),
});

export const contractSignSchema = z.object({
  clientId: z.string().uuid(),
});

// Keep slug check for agency slug availability
export const slugCheckSchema = z.object({
  slug: z.string().min(1),
});
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 5: Create `src/lib/contract-templates.ts`

- **IMPLEMENT**: Template function that generates a CROA-compliant contract for a client. No AI in Phase 1 — static template with client data interpolated.
- **GOTCHA**: CROA §1679b requires: (1) full services description, (2) total cost, (3) 3-day cancellation right, (4) no prohibited claims (no guarantees of score improvement). Contract text is stored verbatim at signing time.

```typescript
import type { Agency, Client } from "@/types";

export function generateCroaContract(agency: Agency, client: Client): string {
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const cancellationDeadline = new Date();
  cancellationDeadline.setDate(cancellationDeadline.getDate() + 3);
  const deadlineStr = cancellationDeadline.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return `CREDIT REPAIR SERVICES AGREEMENT
Prepared under the Credit Repair Organizations Act (CROA), 15 U.S.C. § 1679 et seq.

Date: ${today}
Agency: ${agency.name}
Client: ${client.firstName} ${client.lastName}
Client Email: ${client.email}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CONSUMER CREDIT FILE RIGHTS UNDER STATE AND FEDERAL LAW

You have a right to dispute inaccurate information in your credit report by contacting the credit bureau directly. There is no fee for this. Any reputable credit repair organization will also inform you of your rights and provide you with details on what they can do for you. For questions or complaints about credit repair companies, contact the Federal Trade Commission at 1-877-FTC-HELP (1-877-382-4357) or online at www.ftc.gov.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

RIGHT TO CANCEL

YOU MAY CANCEL THIS CONTRACT, WITHOUT ANY PENALTY OR OBLIGATION, AT ANY TIME BEFORE MIDNIGHT OF THE 3RD BUSINESS DAY AFTER THE DATE YOU SIGNED THIS CONTRACT.

Your cancellation deadline is: ${deadlineStr}

To cancel, notify ${agency.name} in writing. Keep a copy of your cancellation notice.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SERVICES TO BE PERFORMED

${agency.name} agrees to perform the following services on behalf of the Client:

1. Review and analysis of Client's credit reports from Equifax, Experian, and TransUnion
2. Identification of potentially inaccurate, incomplete, unverifiable, or outdated information
3. Preparation and submission of written dispute letters on Client's behalf, with Client authorization
4. Tracking of bureau investigation timelines (30-45 days per FCRA § 611)
5. Reporting of dispute outcomes to Client
6. Ongoing monitoring and advisory services as agreed

All dispute letters are unique and evidence-based per client per FCRA requirements. No identical template letters are sent on behalf of multiple clients.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

PROHIBITED REPRESENTATIONS

${agency.name} makes NO guarantee or representation that:
- Any specific item will be removed from the Client's credit report
- The Client's credit score will increase by any specific amount or at all
- The Client's creditworthiness will improve

Only inaccurate, incomplete, or unverifiable information may be legally disputed. Accurate negative information that is legally reportable CANNOT be permanently removed by any credit repair organization.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

PAYMENT TERMS

Services are billed monthly AFTER the close of each service period. No fees are collected in advance of services rendered, in accordance with the Credit Repair Organizations Act. The specific monthly fee, if any, is disclosed in the agency's separate fee schedule.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CLIENT AUTHORIZATION

By signing this agreement, Client authorizes ${agency.name} to:
- Obtain and review Client's credit reports on Client's behalf
- Prepare and submit dispute correspondence on Client's behalf
- Communicate with credit bureaus, creditors, and collection agencies regarding items in Client's credit file

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

GOVERNING LAW

This agreement is governed by the Credit Repair Organizations Act (15 U.S.C. § 1679 et seq.), the Fair Credit Reporting Act (15 U.S.C. § 1681 et seq.), and applicable state law.

Client acknowledges reading and understanding this agreement and the Consumer Credit File Rights disclosure above.

Client: ${client.firstName} ${client.lastName}
Agency: ${agency.name}
Contract ID: [Generated upon signing]
`;
}

export function calculateCancellationDeadline(signedAt: Date): Date {
  // 3 business days after signing (skip weekends)
  const deadline = new Date(signedAt);
  let daysAdded = 0;
  while (daysAdded < 3) {
    deadline.setDate(deadline.getDate() + 1);
    const day = deadline.getDay();
    if (day !== 0 && day !== 6) daysAdded++; // skip Sunday (0) and Saturday (6)
  }
  return deadline;
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 6: Generate and run Drizzle migration

- **IMPLEMENT**: Generate SQL migration from new schema, then apply it to the database.
- **GOTCHA**: This DROPS all existing link-in-bio tables (profiles, link_items, click_events). Confirm with user before running in production. Safe for dev/greenfield.
- **GOTCHA**: `drizzle-kit push` for dev speed vs `drizzle-kit migrate` for production. Use `push` locally.
- **VALIDATE**:
  ```bash
  npx drizzle-kit generate
  npx drizzle-kit push
  ```
  Then verify tables exist: `npx drizzle-kit studio` or check Neon console.

---

### TASK 7: Create `src/app/api/agencies/route.ts`

- **IMPLEMENT**: `POST /api/agencies` — create agency for authenticated user. Called immediately after Neon Auth signup. Also `GET /api/agencies` to fetch the current user's agency.
- **PATTERN**: Mirror `src/app/api/profile/route.ts` exactly — rate limit → auth → business logic → response
- **IMPORTS**: `auth` from `@/lib/auth/server`, `db` from `@/lib/db`, `agencies`, `teamMembers` from `@/lib/db/schema`, `agencySchema` from `@/lib/validations`, `apiRateLimiter` from `@/lib/rate-limit`

```typescript
import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, teamMembers } from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";
import { agencySchema } from "@/lib/validations";

async function getUser() {
  const { data } = await auth.getSession();
  return data?.user ?? null;
}

// GET /api/agencies — fetch current user's agency
export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = apiRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const agency = await db.query.agencies.findFirst({
    where: eq(agencies.ownerId, user.id),
    with: { teamMembers: true },
  });

  return NextResponse.json({ agency: agency ?? null });
}

// POST /api/agencies — create agency on signup
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = apiRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Idempotent — if agency already exists, return it
  const existing = await db.query.agencies.findFirst({
    where: eq(agencies.ownerId, user.id),
  });
  if (existing) return NextResponse.json({ agency: existing }, { status: 200 });

  const body = await request.json();
  const result = agencySchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.issues[0]?.message }, { status: 400 });
  }

  // Check slug uniqueness
  const slugTaken = await db.query.agencies.findFirst({
    where: eq(agencies.slug, result.data.slug),
  });
  if (slugTaken) {
    return NextResponse.json({ error: "Slug is already taken" }, { status: 409 });
  }

  const [agency] = await db
    .insert(agencies)
    .values({
      ownerId: user.id,
      name: result.data.name,
      slug: result.data.slug,
    })
    .returning();

  // Add owner as team member
  await db.insert(teamMembers).values({
    agencyId: agency.id,
    userId: user.id,
    role: "owner",
  });

  return NextResponse.json({ agency }, { status: 201 });
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 8: Create `src/app/api/clients/route.ts`

- **IMPLEMENT**: `GET /api/clients` (list) + `POST /api/clients` (create with contract).
- **PATTERN**: Same rate limit → auth → agency scope → business logic pattern.
- **GOTCHA**: `POST` creates both the client record AND the contract record in a single transaction. Use `db.transaction()`.
- **IMPORTS**: `generateCroaContract` from `@/lib/contract-templates`, `clientIntakeSchema` from `@/lib/validations`

```typescript
import { desc, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, clientContracts, clients } from "@/lib/db/schema";
import { generateCroaContract } from "@/lib/contract-templates";
import { apiRateLimiter } from "@/lib/rate-limit";
import { clientIntakeSchema } from "@/lib/validations";

async function getUser() {
  const { data } = await auth.getSession();
  return data?.user ?? null;
}

async function getAgency(userId: string) {
  return db.query.agencies.findFirst({ where: eq(agencies.ownerId, userId) });
}

// GET /api/clients — list all clients for agency
export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = apiRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const agency = await getAgency(user.id);
  if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

  const clientList = await db.query.clients.findMany({
    where: eq(clients.agencyId, agency.id),
    with: { contract: true },
    orderBy: [desc(clients.createdAt)],
  });

  return NextResponse.json({ clients: clientList });
}

// POST /api/clients — create client + contract in a transaction
export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = apiRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const agency = await getAgency(user.id);
  if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

  const body = await request.json();
  const result = clientIntakeSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.issues[0]?.message }, { status: 400 });
  }

  const { firstName, lastName, email, phone, goals, notes } = result.data;
  const goalsStr = goals.join(",");
  const contractText = generateCroaContract(agency, {
    id: "", // will be replaced after insert
    agencyId: agency.id,
    firstName,
    lastName,
    email,
    phone: phone ?? "",
    goals: goalsStr,
    status: "active",
    notes: notes ?? "",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const result2 = await db.transaction(async (tx) => {
    const [client] = await tx
      .insert(clients)
      .values({
        agencyId: agency.id,
        firstName,
        lastName,
        email,
        phone: phone ?? "",
        goals: goalsStr,
        notes: notes ?? "",
      })
      .returning();

    const [contract] = await tx
      .insert(clientContracts)
      .values({
        clientId: client.id,
        agencyId: agency.id,
        contractText,
      })
      .returning();

    return { client, contract };
  });

  return NextResponse.json(result2, { status: 201 });
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 9: Create `src/app/api/clients/[id]/route.ts`

- **IMPLEMENT**: `GET /api/clients/[id]` (detail) + `PUT /api/clients/[id]` (update) + `POST /api/clients/[id]/sign-contract` (in a separate route file).
- **PATTERN**: Always include `and(eq(clients.id, id), eq(clients.agencyId, agency.id))` for ownership check.
- **GOTCHA**: `params` in Next.js 15 App Router is async — use `const { id } = await params`.

```typescript
import { and, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, clients } from "@/lib/db/schema";
import { apiRateLimiter } from "@/lib/rate-limit";
import { clientUpdateSchema } from "@/lib/validations";

async function getUser() {
  const { data } = await auth.getSession();
  return data?.user ?? null;
}

async function getAgency(userId: string) {
  return db.query.agencies.findFirst({ where: eq(agencies.ownerId, userId) });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = apiRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const agency = await getAgency(user.id);
  if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

  const { id } = await params;
  const client = await db.query.clients.findFirst({
    where: and(eq(clients.id, id), eq(clients.agencyId, agency.id)),
    with: { contract: true },
  });

  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  return NextResponse.json({ client });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = apiRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const agency = await getAgency(user.id);
  if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

  const body = await request.json();
  const result = clientUpdateSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: result.error.issues[0]?.message }, { status: 400 });
  }

  const { id } = await params;
  const [updated] = await db
    .update(clients)
    .set({ ...result.data, updatedAt: new Date() })
    .where(and(eq(clients.id, id), eq(clients.agencyId, agency.id)))
    .returning();

  if (!updated) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  return NextResponse.json({ client: updated });
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 10: Create `src/app/api/clients/[id]/sign-contract/route.ts`

- **IMPLEMENT**: `POST /api/clients/[id]/sign-contract` — marks contract as signed, sets `signedAt` and `cancellationDeadline`.
- **IMPORTS**: `calculateCancellationDeadline` from `@/lib/contract-templates`, `clientContracts` from schema

```typescript
import { and, eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, clientContracts, clients } from "@/lib/db/schema";
import { calculateCancellationDeadline } from "@/lib/contract-templates";
import { apiRateLimiter } from "@/lib/rate-limit";

async function getUser() {
  const { data } = await auth.getSession();
  return data?.user ?? null;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const ip = request.headers.get("x-forwarded-for") ?? "anonymous";
  const { success } = apiRateLimiter.check(ip);
  if (!success) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const agency = await db.query.agencies.findFirst({
    where: eq(agencies.ownerId, user.id),
  });
  if (!agency) return NextResponse.json({ error: "Agency not found" }, { status: 404 });

  const { id: clientId } = await params;

  // Verify client belongs to agency
  const client = await db.query.clients.findFirst({
    where: and(eq(clients.id, clientId), eq(clients.agencyId, agency.id)),
  });
  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });

  const contract = await db.query.clientContracts.findFirst({
    where: and(
      eq(clientContracts.clientId, clientId),
      eq(clientContracts.agencyId, agency.id),
    ),
  });
  if (!contract) return NextResponse.json({ error: "Contract not found" }, { status: 404 });
  if (contract.status === "signed") {
    return NextResponse.json({ error: "Contract already signed" }, { status: 409 });
  }

  const signedAt = new Date();
  const cancellationDeadline = calculateCancellationDeadline(signedAt);

  const [updated] = await db
    .update(clientContracts)
    .set({ status: "signed", signedAt, cancellationDeadline, updatedAt: new Date() })
    .where(eq(clientContracts.id, contract.id))
    .returning();

  return NextResponse.json({ contract: updated });
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 11: Create `src/hooks/use-agency.ts`

- **IMPLEMENT**: Fetch current user's agency. Called in dashboard pages. Mirror `use-profile.ts` pattern.
- **PATTERN**: `useState` + `useEffect` + `useCallback` for refetch. Returns `{ agency, isLoading, error, refetch }`.

```typescript
"use client";

import { useCallback, useEffect, useState } from "react";
import type { Agency } from "@/types";

export function useAgency() {
  const [agency, setAgency] = useState<Agency | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAgency = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/agencies");
      if (!res.ok) throw new Error("Failed to fetch agency");
      const data = await res.json();
      setAgency(data.agency);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchAgency(); }, [fetchAgency]);

  return { agency, isLoading, error, refetch: fetchAgency };
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 12: Create `src/hooks/use-clients.ts`

- **IMPLEMENT**: Fetch clients list. Returns `{ clients, isLoading, error, refetch }`.
- **PATTERN**: Same as `use-agency.ts`.

```typescript
"use client";

import { useCallback, useEffect, useState } from "react";
import type { ClientWithContract } from "@/types";

export function useClients() {
  const [clients, setClients] = useState<ClientWithContract[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchClients = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/clients");
      if (!res.ok) throw new Error("Failed to fetch clients");
      const data = await res.json();
      setClients(data.clients);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchClients(); }, [fetchClients]);

  return { clients, isLoading, error, refetch: fetchClients };
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 13: Update `src/app/(auth)/signup/page.tsx`

- **IMPLEMENT**: Add "Agency Name" text field before email. On successful signup, POST to `/api/agencies` to create the agency before redirecting to `/dashboard`.
- **PATTERN**: Follow existing signup form pattern — `useState`, fetch, `router.push("/dashboard")`
- **GOTCHA**: Derive the agency slug automatically from the agency name (lowercase, replace spaces with hyphens, strip non-alphanumeric). Show it as a read-only preview. Allow user to override.

Key change to `signup-form.tsx` — after `authClient.signUp.email()` succeeds:
```typescript
// Create agency
await fetch("/api/agencies", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: agencyName, slug: agencySlug }),
});
router.push("/dashboard");
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 14: Update `src/middleware.ts`

- **IMPLEMENT**: Update protected route matcher to include `/dashboard`, `/clients`, and any new ScoreOS routes. Remove old `/editor` and `/analytics`.

```typescript
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/clients/:path*",
    "/settings/:path*",
  ],
};
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 15: Create `src/components/dashboard/sidebar.tsx`

- **IMPLEMENT**: Persistent sidebar with agency name, nav links (Dashboard, Clients, Settings), user email + sign out button. Uses shadcn Sheet for mobile drawer.
- **PATTERN**: `"use client"` component. Use `usePathname()` from `next/navigation` for active link highlighting. Lucide icons for nav items.

Nav links:
```
/dashboard     — LayoutDashboard icon  — "Dashboard"
/clients       — Users icon           — "Clients"
/settings      — Settings icon        — "Settings"
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 16: REPLACE `src/app/(dashboard)/layout.tsx`

- **IMPLEMENT**: Replace editor-only layout with two-column layout: fixed sidebar (hidden on mobile) + main content area. Include mobile hamburger using Sheet.

```typescript
import { Sidebar } from "@/components/dashboard/sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 17: Create `src/app/(dashboard)/dashboard/page.tsx`

- **IMPLEMENT**: Agency overview page. Shows 3 stat cards (Total Clients, Active, Graduated), recent client list (last 5), and "Add Client" CTA.
- **PATTERN**: Server component by default (no `"use client"`). Uses `auth.getSession()` + direct DB query for SSR. Falls back to loading skeleton.
- **GOTCHA**: This is a Server Component — import `db` and `auth` directly, not via hooks.

```typescript
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, clients } from "@/lib/db/schema";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
  const { data } = await auth.getSession();
  if (!data?.user) redirect("/login");

  const agency = await db.query.agencies.findFirst({
    where: eq(agencies.ownerId, data.user.id),
  });
  if (!agency) redirect("/onboarding");

  const allClients = await db.query.clients.findMany({
    where: eq(clients.agencyId, agency.id),
    orderBy: [desc(clients.createdAt)],
  });

  const active = allClients.filter((c) => c.status === "active").length;
  const graduated = allClients.filter((c) => c.status === "graduated").length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Button asChild><Link href="/clients/new">Add Client</Link></Button>
      </div>
      {/* Stat cards + recent clients table */}
    </div>
  );
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 18: Create `src/components/dashboard/stats-card.tsx`

- **IMPLEMENT**: Simple stat card — icon, label, value, optional delta badge. Used on dashboard home.

```typescript
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  description?: string;
}

export function StatsCard({ title, value, icon: Icon, description }: StatsCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
      </CardContent>
    </Card>
  );
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 19: Create `src/components/clients/client-status-badge.tsx`

- **IMPLEMENT**: Colored badge for client status. Uses shadcn Badge with variant override.

```typescript
import { Badge } from "@/components/ui/badge";
import type { ClientStatus } from "@/types";

const statusConfig: Record<ClientStatus, { label: string; variant: "default" | "secondary" | "outline" }> = {
  active: { label: "Active", variant: "default" },
  inactive: { label: "Inactive", variant: "secondary" },
  graduated: { label: "Graduated", variant: "outline" },
};

export function ClientStatusBadge({ status }: { status: ClientStatus }) {
  const config = statusConfig[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 20: Create `src/app/(dashboard)/clients/page.tsx`

- **IMPLEMENT**: Client list page. Server component fetches clients from DB directly. Table with columns: Name, Email, Status, Contract Status, Created, Actions (View).
- **PATTERN**: Server component using `auth.getSession()` + direct DB query (no API call). Include search via URL search params.
- **IMPORTS**: `ClientStatusBadge`, shadcn Table, Link from next/navigation

```typescript
import { desc, eq, ilike, and } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/db";
import { agencies, clients } from "@/lib/db/schema";
import { ClientStatusBadge } from "@/components/clients/client-status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
```

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 21: Create `src/components/clients/intake-form.tsx`

- **IMPLEMENT**: Client intake form component. Collects: First Name, Last Name, Email, Phone (optional), Goals (multi-select checkboxes: Mortgage, Auto Loan, Credit Card, General Improvement), Notes (optional textarea).
- **PATTERN**: `"use client"`. Uses `useState` for form state (no react-hook-form in Phase 1 for simplicity). Validates with `clientIntakeSchema.safeParse()` before submitting. Shows inline field errors.
- **GOTCHA**: Goals is an array — use checkbox group, not a single select.
- **IMPORTS**: `clientIntakeSchema` from `@/lib/validations`, Zod for type inference

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 22: Create `src/app/(dashboard)/clients/new/page.tsx`

- **IMPLEMENT**: New client intake page. Renders `IntakeForm`. On submit, POST to `/api/clients`, then redirect to client detail page at `/clients/[id]`.
- **PATTERN**: `"use client"`. `router.push(\`/clients/${client.id}\`)` on success. Toast on error.

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 23: Create `src/components/clients/contract-preview.tsx`

- **IMPLEMENT**: Displays the generated CROA contract text in a scrollable pre/code block. Shows contract status badge. Has "Sign Contract" button if status is `pending_signature`. On sign, POST to `/api/clients/[id]/sign-contract`.
- **PATTERN**: `"use client"`. Toast feedback. Disable button while signing.

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 24: Create `src/app/(dashboard)/clients/[id]/page.tsx`

- **IMPLEMENT**: Client detail page. Two-column layout: left (client info, status, edit button), right (contract preview + sign action, goals list).
- **PATTERN**: Server component fetches client + contract. Pass to client components for interactivity.
- **GOTCHA**: `params` is async in Next.js 15 — `const { id } = await params`

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 25: Delete link-in-bio files

- **IMPLEMENT**: Remove all files specific to the old link-in-bio app that are no longer used.
- **VALIDATE**:
  ```bash
  rm -rf src/app/(dashboard)/editor
  rm -f src/app/api/profile/route.ts
  rm -rf src/app/api/links
  rm -rf src/app/api/slug
  rm -rf src/components/editor
  rm -rf src/components/preview
  rm -rf src/components/themes
  rm -f src/hooks/use-profile.ts
  npx tsc --noEmit
  ```

---

### TASK 26: Update `src/app/page.tsx` — ScoreOS landing page

- **IMPLEMENT**: Replace link-in-bio hero with ScoreOS agency-facing landing page. Key message: "The Agentic OS for Credit Repair Agencies." CTA: "Start Free Trial" → `/signup`.

- **VALIDATE**: `npx tsc --noEmit`

---

### TASK 27: Update unit tests in `src/lib/__tests__/validations.test.ts`

- **IMPLEMENT**: Replace link-in-bio test cases (profileSchema, linkItemSchema, reorderSchema) with ScoreOS schemas (agencySchema, clientIntakeSchema, contractSignSchema). Keep rate-limit tests unchanged.
- **PATTERN**: Mirror existing test structure — `describe` blocks, `it("should accept valid...")` / `it("should reject invalid...")`

Tests to add:
```
agencySchema:
  - valid agency (name + valid slug)
  - rejects name < 2 chars
  - rejects reserved slugs
  - rejects slug with uppercase
  - rejects slug starting with hyphen

clientIntakeSchema:
  - valid client with all fields
  - valid client — phone optional
  - rejects missing firstName
  - rejects invalid email
  - rejects empty goals array
  - rejects invalid goal value
```

- **VALIDATE**: `npm run test:run`

---

### TASK 28: Add E2E test scripts

- **IMPLEMENT**: Add two new E2E shell scripts for the core Phase 1 flows.

`tests/e2e/agency-signup.sh`:
```bash
#!/bin/bash
# Test: Agency owner can sign up and create an agency
# 1. Navigate to /signup
# 2. Fill agency name, email, password
# 3. Submit
# 4. Assert redirected to /dashboard
# 5. Assert agency name visible in sidebar
```

`tests/e2e/client-intake.sh`:
```bash
#!/bin/bash
# Test: Agency owner can onboard a new client
# 1. Navigate to /clients/new
# 2. Fill client intake form
# 3. Submit
# 4. Assert redirected to /clients/[id]
# 5. Assert contract preview visible with status "Pending Signature"
# 6. Click "Sign Contract"
# 7. Assert contract status changes to "Signed"
```

- **VALIDATE**: `npm run test:e2e` (requires dev server running at localhost:3000)

---

### TASK 29: Run full lint + type check + test suite

- **VALIDATE**:
  ```bash
  npm run lint:fix
  npx tsc --noEmit
  npm run test:run
  npm run build
  ```
  All must pass with zero errors.

---

## TESTING STRATEGY

### Unit Tests

Framework: **Vitest** (already configured in `vitest.config.mts`)
Location: `src/lib/__tests__/`

Test `agencySchema` (8 cases):
- Valid name + valid slug ✓
- Name too short (< 2 chars) ✗
- Slug with uppercase letters ✗
- Slug starting with hyphen ✗
- Reserved slug (e.g., "dashboard") ✗
- Slug too short (< 3 chars) ✗
- Slug too long (> 40 chars) ✗
- Valid slug with hyphens ✓

Test `clientIntakeSchema` (9 cases):
- All fields valid with all goals ✓
- Phone optional — valid without phone ✓
- Missing firstName → error ✗
- Invalid email format ✗
- Goals array empty → error ✗
- Invalid goal value → error ✗
- Notes over 500 chars → error ✗
- Valid single goal ✓
- Valid multi-goal ✓

### Integration Tests

Not in scope for Phase 1 — covered by E2E scripts.

### Edge Cases

- Agency slug collision on signup (user A and B pick same slug simultaneously) → 409 handled
- Client intake with all optional fields omitted → should succeed
- Signing a contract that's already signed → 409 handled
- Client fetch from wrong agency (cross-agency access) → 404 (ownership scoping)
- Dashboard page before agency created (new user with no agency) → redirect to `/onboarding` or `/signup`

---

## VALIDATION COMMANDS

### Level 1: Lint + Format
```bash
npm run lint:fix
npm run lint
```

### Level 2: Type Check
```bash
npx tsc --noEmit
```

### Level 3: Unit Tests
```bash
npm run test:run
```

### Level 4: Build
```bash
npm run build
```

### Level 5: Manual Smoke Test
```
1. npm run dev
2. Navigate to http://localhost:3000 — verify ScoreOS landing page
3. Click "Start Free Trial" → /signup
4. Sign up with agency name + email + password → verify redirect to /dashboard
5. Verify agency name appears in sidebar
6. Click "Add Client" → /clients/new
7. Fill intake form → verify redirect to /clients/[id]
8. Verify contract preview shows CROA text
9. Click "Sign Contract" → verify status changes to "Signed"
10. Navigate to /clients → verify client appears in table
```

### Level 6: Database Verification (Neon Console)
```
SELECT * FROM agencies;
SELECT * FROM clients;
SELECT * FROM client_contracts;
```

---

## ACCEPTANCE CRITERIA

- [ ] New database schema deployed (agencies, team_members, clients, client_contracts tables)
- [ ] Agency owner can sign up and create an agency in < 2 minutes
- [ ] Agency name and slug visible in dashboard sidebar after signup
- [ ] Agency owner can onboard a new client with full intake form
- [ ] CROA-compliant contract auto-generated and displayed after intake
- [ ] Contract can be signed (status changes from pending_signature → signed)
- [ ] Client list page shows all agency clients with status badges
- [ ] Client detail page shows client info + contract status
- [ ] All API routes return 401 for unauthenticated requests
- [ ] All API routes return 404 when client/agency doesn't belong to authenticated user (cross-agency scoping)
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] `npm run lint` passes with zero errors
- [ ] `npm run test:run` passes all 17+ unit tests
- [ ] `npm run build` succeeds with no errors

---

## COMPLETION CHECKLIST

- [ ] All 29 tasks completed in order
- [ ] Schema migration applied and tables verified in Neon
- [ ] All TypeScript compiles clean
- [ ] All existing tests passing + new tests added
- [ ] Manual smoke test passes all 10 steps
- [ ] `npm run build` succeeds
- [ ] No link-in-bio files remain in codebase

---

## NOTES

**On CROA Contract Template:**
The Phase 1 contract is a template-based generator (no AI). Phase 2 will add Claude-powered contract customization that tailors services description and language to each agency's specific service offerings. For now, the static template covers all mandatory CROA disclosures.

**On Schema Simplifications:**
- `goals` is stored as a comma-separated string (e.g., `"mortgage,auto_loan"`) for simplicity in Phase 1. Phase 2 will normalize this into a separate `client_goals` table.
- SSN and DOB are explicitly out of scope for Phase 1 (PII handling requires encryption strategy, SOC 2 review). Add in Phase 2 with AES-256 at-rest encryption.
- Team member invitations (email-based invite flow) are out of scope for Phase 1. The agency owner is the only user. Multi-seat team management comes in Phase 2.

**On the Existing Codebase:**
The link-in-bio infrastructure (Next.js 15, Neon Auth, Drizzle, shadcn/ui, Biome, Vitest) is fully reusable and should NOT be replaced. Only the domain-specific files (schema, routes, components, pages) are being replaced.

**On Multi-Tenancy:**
Every DB query in every API route MUST scope results to the authenticated user's agency. Never trust a client-supplied `agencyId`. Always derive the agency from `auth.getSession()` → `user.id` → `agencies.ownerId`.

**Confidence Score: 8.5/10**
The plan is complete and actionable. Execution risk is low given the reuse of existing infrastructure. The main risks are (1) Drizzle migration destroying dev data (expected and acceptable for greenfield), (2) Next.js 15 async `params` pattern (well-documented, included in GOTCHA notes).
