CREATE TYPE "public"."personne_groupe" AS ENUM('famille', 'amis', 'travail', 'autres');--> statement-breakpoint
CREATE TABLE "idees" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "idees_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"personne_id" integer NOT NULL,
	"author_id" text,
	"text" text NOT NULL,
	"details" text,
	"bought_for" integer
);
--> statement-breakpoint
CREATE TABLE "personnes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "personnes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"day" integer NOT NULL,
	"month" integer NOT NULL,
	"year" integer,
	"groupe" "personne_groupe" NOT NULL,
	"user_id" text,
	"notes" text,
	"photo_id" integer,
	CONSTRAINT "personnes_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "personnes_day" CHECK ("personnes"."day" between 1 and 31),
	CONSTRAINT "personnes_month" CHECK ("personnes"."month" between 1 and 12)
);
--> statement-breakpoint
ALTER TABLE "idees" ADD CONSTRAINT "idees_personne_id_personnes_id_fk" FOREIGN KEY ("personne_id") REFERENCES "public"."personnes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "idees" ADD CONSTRAINT "idees_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personnes" ADD CONSTRAINT "personnes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personnes" ADD CONSTRAINT "personnes_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idees_personne" ON "idees" USING btree ("personne_id");