CREATE TYPE "public"."activite_kind" AS ENUM('course', 'velo', 'renfo');--> statement-breakpoint
CREATE TYPE "public"."exercice_unit" AS ENUM('repetitions', 'secondes');--> statement-breakpoint
CREATE TYPE "public"."exercice_zone" AS ENUM('jambes', 'bras', 'ventre', 'corps', 'souffle');--> statement-breakpoint
CREATE TABLE "activites" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "activites_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"kind" "activite_kind" NOT NULL,
	"name" text NOT NULL,
	"date" date NOT NULL,
	"duration" integer NOT NULL,
	"distance" integer,
	"calories" integer,
	CONSTRAINT "activites_duration" CHECK ("activites"."duration" > 0)
);
--> statement-breakpoint
CREATE TABLE "exercices" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "exercices_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text,
	"name" text NOT NULL,
	"zone" "exercice_zone" NOT NULL,
	"drawing" text NOT NULL,
	"met" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fitness_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"weight" integer,
	"rest" integer DEFAULT 20 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "programme_exercices" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "programme_exercices_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"programme_id" integer NOT NULL,
	"exercice_id" integer NOT NULL,
	"position" integer NOT NULL,
	"unit" "exercice_unit" NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "programme_exercices_quantity" CHECK ("programme_exercices"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "programmes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "programmes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"rounds" integer NOT NULL,
	CONSTRAINT "programmes_rounds" CHECK ("programmes"."rounds" between 1 and 20)
);
--> statement-breakpoint
ALTER TABLE "activites" ADD CONSTRAINT "activites_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercices" ADD CONSTRAINT "exercices_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fitness_settings" ADD CONSTRAINT "fitness_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programme_exercices" ADD CONSTRAINT "programme_exercices_programme_id_programmes_id_fk" FOREIGN KEY ("programme_id") REFERENCES "public"."programmes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programme_exercices" ADD CONSTRAINT "programme_exercices_exercice_id_exercices_id_fk" FOREIGN KEY ("exercice_id") REFERENCES "public"."exercices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activites_user_date" ON "activites" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "exercices_user" ON "exercices" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "programme_exercices_programme" ON "programme_exercices" USING btree ("programme_id");--> statement-breakpoint
CREATE INDEX "programmes_user" ON "programmes" USING btree ("user_id");--> statement-breakpoint
-- Exercices de base, proposés à tout le monde
INSERT INTO "exercices" ("name", "zone", "drawing", "met") VALUES
    ('Squats', 'jambes', 'squats', 50),
    ('Pompes', 'bras', 'pompes', 50),
    ('Gainage', 'ventre', 'gainage', 35),
    ('Fentes', 'jambes', 'fentes', 50),
    ('Jumping jacks', 'corps', 'jumping-jacks', 80),
    ('Montées de genoux', 'souffle', 'montees-genoux', 80),
    ('Pompes sur les genoux', 'bras', 'pompes-genoux', 38),
    ('Grimpeur', 'souffle', 'grimpeur', 80),
    ('Burpees', 'corps', 'burpees', 80),
    ('Pont fessier', 'jambes', 'pont-fessier', 35),
    ('Crunchs', 'ventre', 'crunchs', 35),
    ('Relevés de jambes', 'ventre', 'releves-jambes', 35),
    ('Superman', 'ventre', 'superman', 28),
    ('Chaise contre un mur', 'jambes', 'chaise', 35),
    ('Pompes piquées', 'bras', 'pompes-piquees', 50),
    ('Planche bras tendus', 'ventre', 'planche', 35),
    ('Squats sautés', 'souffle', 'squats-sautes', 80),
    ('Talons-fesses', 'souffle', 'talons-fesses', 80),
    ('Montées sur pointes', 'jambes', 'pointes', 35),
    ('Bird dog', 'ventre', 'bird-dog', 28);
