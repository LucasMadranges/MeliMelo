CREATE TYPE "public"."stock_place" AS ENUM('frigo', 'congelateur', 'placards');--> statement-breakpoint
CREATE TABLE "codes_barres" (
	"code" text PRIMARY KEY NOT NULL,
	"ingredient_id" integer NOT NULL,
	"quantity" numeric(8, 2),
	"unit" "ingredient_unit" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stocks" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "stocks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"ingredient_id" integer NOT NULL,
	"quantity" numeric(8, 2),
	"unit" "ingredient_unit" NOT NULL,
	"place" "stock_place" NOT NULL,
	"expires_on" date,
	CONSTRAINT "stocks_quantity" CHECK ("stocks"."quantity" > 0)
);
--> statement-breakpoint
ALTER TABLE "ingredients" ADD COLUMN "place" "stock_place";--> statement-breakpoint
ALTER TABLE "codes_barres" ADD CONSTRAINT "codes_barres_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stocks" ADD CONSTRAINT "stocks_ingredient_id_ingredients_id_fk" FOREIGN KEY ("ingredient_id") REFERENCES "public"."ingredients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "codes_barres_ingredient" ON "codes_barres" USING btree ("ingredient_id");--> statement-breakpoint
CREATE INDEX "stocks_ingredient" ON "stocks" USING btree ("ingredient_id");