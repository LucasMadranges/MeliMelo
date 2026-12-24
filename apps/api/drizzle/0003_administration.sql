ALTER TABLE "user" ADD COLUMN "role" text DEFAULT 'member' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "invited_at" timestamp;--> statement-breakpoint
UPDATE "user" SET "role" = 'admin';
