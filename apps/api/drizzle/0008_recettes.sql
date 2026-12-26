CREATE TYPE "public"."ingredient_unit" AS ENUM('piece', 'g', 'kg', 'ml', 'cl', 'l', 'cuillere-soupe', 'cuillere-cafe', 'pincee');--> statement-breakpoint
CREATE TYPE "public"."plat_category" AS ENUM('entree', 'plat', 'dessert');--> statement-breakpoint
CREATE TYPE "public"."repas_moment" AS ENUM('midi', 'soir');--> statement-breakpoint
CREATE TABLE "ingredients" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "ingredients_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plat_etapes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "plat_etapes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"plat_id" integer NOT NULL,
	"position" integer NOT NULL,
	"text" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plat_ingredients" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "plat_ingredients_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"plat_id" integer NOT NULL,
	"ingredient_id" integer NOT NULL,
	"position" integer NOT NULL,
	"quantity" numeric(8, 2),
	"unit" "ingredient_unit" NOT NULL,
	CONSTRAINT "plat_ingredients_quantity" CHECK ("plat_ingredients"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "plats" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "plats_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"category" "plat_category" NOT NULL,
	"servings" integer NOT NULL,
	"prep_minutes" integer,
	"cook_minutes" integer,
	"favorite" boolean DEFAULT false NOT NULL,
	"photo_id" integer,
	CONSTRAINT "plats_servings" CHECK ("plats"."servings" > 0)
);
--> statement-breakpoint
CREATE TABLE "repas" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "repas_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"date" date NOT NULL,
	"moment" "repas_moment" NOT NULL,
	"plat_id" integer NOT NULL,
	"servings" integer NOT NULL,
	CONSTRAINT "repas_date_moment" UNIQUE("date","moment"),
	CONSTRAINT "repas_servings" CHECK ("repas"."servings" > 0)
);
--> statement-breakpoint
ALTER TABLE "plat_etapes" ADD CONSTRAINT "plat_etapes_plat_id_plats_id_fk" FOREIGN KEY ("plat_id") REFERENCES "public"."plats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plat_ingredients" ADD CONSTRAINT "plat_ingredients_plat_id_plats_id_fk" FOREIGN KEY ("plat_id") REFERENCES "public"."plats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plat_ingredients" ADD CONSTRAINT "plat_ingredients_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plats" ADD CONSTRAINT "plats_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "repas" ADD CONSTRAINT "repas_plat_id_plats_id_fk" FOREIGN KEY ("plat_id") REFERENCES "public"."plats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ingredients_name" ON "ingredients" USING btree (lower("name"));--> statement-breakpoint
CREATE INDEX "plat_etapes_plat" ON "plat_etapes" USING btree ("plat_id");--> statement-breakpoint
CREATE INDEX "plat_ingredients_plat" ON "plat_ingredients" USING btree ("plat_id");--> statement-breakpoint
CREATE INDEX "plat_ingredients_ingredient" ON "plat_ingredients" USING btree ("ingredient_id");--> statement-breakpoint
CREATE INDEX "repas_plat" ON "repas" USING btree ("plat_id");