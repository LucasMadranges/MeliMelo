CREATE TABLE "calendrier_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"anniversaires" boolean DEFAULT true NOT NULL,
	"chats" boolean DEFAULT true NOT NULL,
	"repas" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "icloud_calendriers" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "icloud_calendriers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"url" text NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"is_read_only" boolean NOT NULL,
	"is_shared" boolean NOT NULL,
	"is_shown" boolean DEFAULT true NOT NULL,
	CONSTRAINT "icloud_calendriers_url" UNIQUE("user_id","url")
);
--> statement-breakpoint
CREATE TABLE "icloud_comptes" (
	"user_id" text PRIMARY KEY NOT NULL,
	"apple_id" text NOT NULL,
	"password" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "calendrier_settings" ADD CONSTRAINT "calendrier_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "icloud_calendriers" ADD CONSTRAINT "icloud_calendriers_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "icloud_comptes" ADD CONSTRAINT "icloud_comptes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;