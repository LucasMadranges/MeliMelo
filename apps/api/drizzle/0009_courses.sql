CREATE TYPE "public"."rayon" AS ENUM('fruits-legumes', 'frais', 'viandes-poissons', 'epicerie', 'boulangerie', 'surgeles', 'boissons', 'maison', 'animaux', 'autre');--> statement-breakpoint
CREATE TABLE "articles" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "articles_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"ingredient_id" integer NOT NULL,
	"quantity" numeric(8, 2),
	"unit" "ingredient_unit" NOT NULL,
	"checked" boolean DEFAULT false NOT NULL,
	CONSTRAINT "articles_quantity" CHECK ("articles"."quantity" > 0)
);
--> statement-breakpoint
ALTER TABLE "ingredients" ADD COLUMN "rayon" "rayon";--> statement-breakpoint
ALTER TABLE "repas" ADD COLUMN "added" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "articles" ADD CONSTRAINT "articles_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "articles_ingredient" ON "articles" USING btree ("ingredient_id");