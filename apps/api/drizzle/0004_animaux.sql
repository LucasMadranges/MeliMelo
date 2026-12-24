CREATE TYPE "public"."chat_sex" AS ENUM('femelle', 'male');--> statement-breakpoint
CREATE TYPE "public"."produit_kind" AS ENUM('croquettes', 'patee', 'friandise');--> statement-breakpoint
CREATE TYPE "public"."produit_status" AS ENUM('actuel', 'a-eviter');--> statement-breakpoint
CREATE TYPE "public"."soin_kind" AS ENUM('vaccin', 'vermifuge', 'antipuces', 'autre');--> statement-breakpoint
CREATE TABLE "chats" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "chats_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"birth_date" date NOT NULL,
	"sex" "chat_sex" NOT NULL,
	"sterilized" boolean NOT NULL,
	"breed" text,
	"ideal_weight" integer,
	"chip" text,
	"vet" text,
	"photo_id" integer,
	CONSTRAINT "chats_ideal_weight" CHECK ("chats"."ideal_weight" > 0)
);
--> statement-breakpoint
CREATE TABLE "pesees" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pesees_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"chat_id" integer NOT NULL,
	"date" date NOT NULL,
	"weight" integer NOT NULL,
	CONSTRAINT "pesees_date" UNIQUE("chat_id","date"),
	CONSTRAINT "pesees_weight" CHECK ("pesees"."weight" > 0)
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "photos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"data" "bytea" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "produits" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "produits_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"chat_id" integer NOT NULL,
	"kind" "produit_kind" NOT NULL,
	"name" text NOT NULL,
	"details" text,
	"quantity" text,
	"status" "produit_status" NOT NULL,
	"photo_id" integer
);
--> statement-breakpoint
CREATE TABLE "rendez_vous" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "rendez_vous_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"chat_id" integer NOT NULL,
	"reason" text NOT NULL,
	"date" date NOT NULL,
	"time" text NOT NULL,
	"vet" text,
	"address" text,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "soins" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "soins_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"chat_id" integer NOT NULL,
	"kind" "soin_kind" NOT NULL,
	"name" text NOT NULL,
	"date" date NOT NULL,
	"repeat_months" integer,
	"done" boolean DEFAULT false NOT NULL,
	CONSTRAINT "soins_repeat" CHECK ("soins"."repeat_months" > 0)
);
--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pesees" ADD CONSTRAINT "pesees_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produits" ADD CONSTRAINT "produits_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "produits" ADD CONSTRAINT "produits_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rendez_vous" ADD CONSTRAINT "rendez_vous_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soins" ADD CONSTRAINT "soins_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "produits_chat" ON "produits" USING btree ("chat_id");--> statement-breakpoint
CREATE INDEX "rendez_vous_chat" ON "rendez_vous" USING btree ("chat_id");--> statement-breakpoint
CREATE INDEX "soins_chat" ON "soins" USING btree ("chat_id");