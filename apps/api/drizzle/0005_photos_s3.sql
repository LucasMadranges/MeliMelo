ALTER TABLE "photos" ADD COLUMN "key" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "photos" DROP COLUMN "data";--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_key_unique" UNIQUE("key");