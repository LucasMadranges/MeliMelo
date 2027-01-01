CREATE TYPE "public"."carte_color" AS ENUM('lagon', 'ambre', 'rouge', 'bleu', 'violet', 'rose', 'vert', 'encre');--> statement-breakpoint
CREATE TYPE "public"."carte_format" AS ENUM('QRCode', 'Aztec', 'PDF417', 'DataMatrix', 'Code128', 'Code39', 'Code93', 'ITF', 'EAN13', 'EAN8', 'UPCE', 'Codabar');--> statement-breakpoint
CREATE TABLE "cartes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "cartes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"code" text NOT NULL,
	"format" "carte_format" NOT NULL,
	"color" "carte_color" NOT NULL,
	"owner_id" text,
	"notes" text,
	"favorite" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cartes" ADD CONSTRAINT "cartes_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;