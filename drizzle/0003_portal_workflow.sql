CREATE TYPE "public"."client_portal_user_status" AS ENUM('pending', 'active', 'revoked');
--> statement-breakpoint
CREATE TYPE "public"."client_portal_invite_status" AS ENUM('pending', 'accepted', 'expired', 'revoked');
--> statement-breakpoint
CREATE TYPE "public"."client_task_status" AS ENUM(
	'open',
	'submitted',
	'in_review',
	'approved',
	'rejected',
	'completed',
	'expired'
);
--> statement-breakpoint
CREATE TYPE "public"."client_task_priority" AS ENUM('low', 'medium', 'high');
--> statement-breakpoint
CREATE TYPE "public"."client_document_submission_status" AS ENUM('draft', 'submitted', 'received');
--> statement-breakpoint
CREATE TYPE "public"."client_document_review_status" AS ENUM(
	'pending',
	'approved',
	'rejected',
	'needs_revision'
);
--> statement-breakpoint
CREATE TABLE "client_portal_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"email" text NOT NULL,
	"display_name" text DEFAULT '' NOT NULL,
	"status" "client_portal_user_status" DEFAULT 'pending' NOT NULL,
	"last_seen_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_portal_users_client_id_unique" UNIQUE("client_id")
);
--> statement-breakpoint
CREATE TABLE "portal_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"client_portal_user_id" uuid,
	"email" text NOT NULL,
	"token_hash" text NOT NULL,
	"status" "client_portal_invite_status" DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"sent_at" timestamp with time zone,
	"accepted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "portal_invites_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "client_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agency_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"client_portal_user_id" uuid,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"status" "client_task_status" DEFAULT 'open' NOT NULL,
	"priority" "client_task_priority" DEFAULT 'medium' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"due_date" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"review_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "client_portal_users" ADD CONSTRAINT "client_portal_users_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "client_portal_users" ADD CONSTRAINT "client_portal_users_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "portal_invites" ADD CONSTRAINT "portal_invites_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "portal_invites" ADD CONSTRAINT "portal_invites_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "portal_invites" ADD CONSTRAINT "portal_invites_client_portal_user_id_client_portal_users_id_fk" FOREIGN KEY ("client_portal_user_id") REFERENCES "public"."client_portal_users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "client_tasks" ADD CONSTRAINT "client_tasks_agency_id_agencies_id_fk" FOREIGN KEY ("agency_id") REFERENCES "public"."agencies"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "client_tasks" ADD CONSTRAINT "client_tasks_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "client_tasks" ADD CONSTRAINT "client_tasks_client_portal_user_id_client_portal_users_id_fk" FOREIGN KEY ("client_portal_user_id") REFERENCES "public"."client_portal_users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD COLUMN "client_task_id" uuid;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD COLUMN "client_portal_user_id" uuid;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD COLUMN "submission_status" "client_document_submission_status" DEFAULT 'submitted' NOT NULL;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD COLUMN "review_status" "client_document_review_status" DEFAULT 'pending' NOT NULL;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD COLUMN "submitted_at" timestamp with time zone DEFAULT now() NOT NULL;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD COLUMN "reviewed_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD COLUMN "reviewed_by_user_id" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD COLUMN "review_notes" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD CONSTRAINT "client_documents_client_task_id_client_tasks_id_fk" FOREIGN KEY ("client_task_id") REFERENCES "public"."client_tasks"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "client_documents" ADD CONSTRAINT "client_documents_client_portal_user_id_client_portal_users_id_fk" FOREIGN KEY ("client_portal_user_id") REFERENCES "public"."client_portal_users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "idx_client_portal_users_agency_id" ON "client_portal_users" USING btree ("agency_id");
--> statement-breakpoint
CREATE INDEX "idx_client_portal_users_client_id" ON "client_portal_users" USING btree ("client_id");
--> statement-breakpoint
CREATE INDEX "idx_client_portal_users_status" ON "client_portal_users" USING btree ("status");
--> statement-breakpoint
CREATE INDEX "idx_portal_invites_agency_id" ON "portal_invites" USING btree ("agency_id");
--> statement-breakpoint
CREATE INDEX "idx_portal_invites_client_id" ON "portal_invites" USING btree ("client_id");
--> statement-breakpoint
CREATE INDEX "idx_portal_invites_status" ON "portal_invites" USING btree ("status");
--> statement-breakpoint
CREATE INDEX "idx_portal_invites_expires_at" ON "portal_invites" USING btree ("expires_at");
--> statement-breakpoint
CREATE INDEX "idx_client_tasks_agency_id" ON "client_tasks" USING btree ("agency_id");
--> statement-breakpoint
CREATE INDEX "idx_client_tasks_client_id" ON "client_tasks" USING btree ("client_id");
--> statement-breakpoint
CREATE INDEX "idx_client_tasks_client_portal_user_id" ON "client_tasks" USING btree ("client_portal_user_id");
--> statement-breakpoint
CREATE INDEX "idx_client_tasks_status" ON "client_tasks" USING btree ("status");
--> statement-breakpoint
CREATE INDEX "idx_client_tasks_priority" ON "client_tasks" USING btree ("priority");
--> statement-breakpoint
CREATE INDEX "idx_client_tasks_due_date" ON "client_tasks" USING btree ("due_date");
--> statement-breakpoint
CREATE INDEX "idx_client_documents_client_task_id" ON "client_documents" USING btree ("client_task_id");
--> statement-breakpoint
CREATE INDEX "idx_client_documents_client_portal_user_id" ON "client_documents" USING btree ("client_portal_user_id");
--> statement-breakpoint
CREATE INDEX "idx_client_documents_submission_status" ON "client_documents" USING btree ("submission_status");
--> statement-breakpoint
CREATE INDEX "idx_client_documents_review_status" ON "client_documents" USING btree ("review_status");
