CREATE TYPE "public"."medicament_unit" AS ENUM('comprime', 'gelule', 'sachet', 'ampoule', 'dose', 'flacon', 'tube', 'piece');--> statement-breakpoint
CREATE TYPE "public"."medicament_usage" AS ENUM('douleur', 'rhume', 'allergie', 'peau', 'digestion', 'premiers-soins', 'autre');--> statement-breakpoint
ALTER TYPE "public"."rayon" ADD VALUE 'pharmacie' BEFORE 'animaux';--> statement-breakpoint
CREATE TABLE "medicament_boites" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "medicament_boites_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"medicament_id" integer NOT NULL,
	"quantity" integer,
	"expires_on" date,
	CONSTRAINT "medicament_boites_quantity" CHECK ("medicament_boites"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "medicament_codes" (
	"code" text PRIMARY KEY NOT NULL,
	"medicament_id" integer NOT NULL,
	"quantity" integer
);
--> statement-breakpoint
CREATE TABLE "medicaments" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "medicaments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"unit" "medicament_unit" NOT NULL,
	"usages" "medicament_usage"[] NOT NULL,
	"threshold" integer,
	"notes" text,
	"photo_id" integer,
	"article_id" integer,
	"ordered" boolean DEFAULT false NOT NULL,
	CONSTRAINT "medicaments_threshold" CHECK ("medicaments"."threshold" > 0)
);
--> statement-breakpoint
CREATE TABLE "medicaments_officiels" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"quantity" integer,
	"unit" "medicament_unit" NOT NULL,
	"imported_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "medicament_boites" ADD CONSTRAINT "medicament_boites_medicament_id_medicaments_id_fk" FOREIGN KEY ("medicament_id") REFERENCES "public"."medicaments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medicament_codes" ADD CONSTRAINT "medicament_codes_medicament_id_medicaments_id_fk" FOREIGN KEY ("medicament_id") REFERENCES "public"."medicaments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medicaments" ADD CONSTRAINT "medicaments_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "medicaments" ADD CONSTRAINT "medicaments_article_id_articles_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "medicament_boites_medicament" ON "medicament_boites" USING btree ("medicament_id");--> statement-breakpoint
CREATE INDEX "medicament_codes_medicament" ON "medicament_codes" USING btree ("medicament_id");--> statement-breakpoint
CREATE UNIQUE INDEX "medicaments_name" ON "medicaments" USING btree (lower("name"));