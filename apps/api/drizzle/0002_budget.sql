CREATE TYPE "public"."transaction_kind" AS ENUM('depense', 'revenu', 'epargne');--> statement-breakpoint
CREATE TABLE "budget_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"month_start_day" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "budget_settings_day" CHECK ("budget_settings"."month_start_day" between 1 and 31)
);
--> statement-breakpoint
CREATE TABLE "budget_types" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "budget_types_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	CONSTRAINT "budget_types_name" UNIQUE("user_id","name")
);
--> statement-breakpoint
CREATE TABLE "charges_fixes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "charges_fixes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"amount" integer NOT NULL,
	"type_id" integer NOT NULL,
	"day" integer NOT NULL,
	"month" integer,
	"generated_period" text NOT NULL,
	CONSTRAINT "charges_fixes_amount" CHECK ("charges_fixes"."amount" > 0),
	CONSTRAINT "charges_fixes_day" CHECK ("charges_fixes"."day" between 1 and 31),
	CONSTRAINT "charges_fixes_month" CHECK ("charges_fixes"."month" between 1 and 12)
);
--> statement-breakpoint
CREATE TABLE "epargnes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "epargnes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"goal" integer,
	"amount" integer NOT NULL,
	"day" integer NOT NULL,
	"generated_period" text NOT NULL,
	CONSTRAINT "epargnes_goal" CHECK ("epargnes"."goal" > 0),
	CONSTRAINT "epargnes_amount" CHECK ("epargnes"."amount" > 0),
	CONSTRAINT "epargnes_day" CHECK ("epargnes"."day" between 1 and 31)
);
--> statement-breakpoint
CREATE TABLE "pochettes" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "pochettes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"amount" integer NOT NULL,
	"type_id" integer NOT NULL,
	CONSTRAINT "pochettes_type" UNIQUE("user_id","type_id"),
	CONSTRAINT "pochettes_amount" CHECK ("pochettes"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "revenus" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "revenus_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"amount" integer NOT NULL,
	"day" integer NOT NULL,
	"generated_period" text NOT NULL,
	CONSTRAINT "revenus_amount" CHECK ("revenus"."amount" > 0),
	CONSTRAINT "revenus_day" CHECK ("revenus"."day" between 1 and 31)
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "transactions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"kind" "transaction_kind" NOT NULL,
	"name" text NOT NULL,
	"amount" integer NOT NULL,
	"date" date NOT NULL,
	"type_id" integer,
	"epargne_id" integer,
	"recurring" boolean DEFAULT false NOT NULL,
	CONSTRAINT "transactions_amount" CHECK ("transactions"."amount" > 0)
);
--> statement-breakpoint
ALTER TABLE "budget_settings" ADD CONSTRAINT "budget_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "budget_types" ADD CONSTRAINT "budget_types_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charges_fixes" ADD CONSTRAINT "charges_fixes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "charges_fixes" ADD CONSTRAINT "charges_fixes_type_id_budget_types_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."budget_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "epargnes" ADD CONSTRAINT "epargnes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pochettes" ADD CONSTRAINT "pochettes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pochettes" ADD CONSTRAINT "pochettes_type_id_budget_types_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."budget_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "revenus" ADD CONSTRAINT "revenus_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_type_id_budget_types_id_fk" FOREIGN KEY ("type_id") REFERENCES "public"."budget_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_epargne_id_epargnes_id_fk" FOREIGN KEY ("epargne_id") REFERENCES "public"."epargnes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "charges_fixes_user" ON "charges_fixes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "epargnes_user" ON "epargnes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "revenus_user" ON "revenus" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transactions_user_date" ON "transactions" USING btree ("user_id","date");