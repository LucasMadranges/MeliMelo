CREATE TABLE "page_edits" (
	"page_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"edited_at" timestamp with time zone NOT NULL,
	CONSTRAINT "page_edits_user_id_page_id_pk" PRIMARY KEY("user_id","page_id")
);
--> statement-breakpoint
ALTER TABLE "page_edits" ADD CONSTRAINT "page_edits_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "page_edits" ADD CONSTRAINT "page_edits_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "page_edits" ("page_id", "user_id", "edited_at") SELECT "id", "updated_by", "updated_at" FROM "pages" WHERE "updated_by" IS NOT NULL;
