CREATE TABLE "kartu_foto" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mime" text NOT NULL,
	"isi" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kenalan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" text NOT NULL,
	"wa" text NOT NULL,
	"bisnis" text DEFAULT '' NOT NULL,
	"asal" text NOT NULL,
	"chapter" text,
	"profile_id" uuid,
	"pembeli_id" uuid,
	"lama" boolean DEFAULT false NOT NULL,
	"token" text,
	"status" text DEFAULT 'masuk' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "kenalan" ADD CONSTRAINT "kenalan_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kenalan" ADD CONSTRAINT "kenalan_pembeli_id_pembeli_id_fk" FOREIGN KEY ("pembeli_id") REFERENCES "public"."pembeli"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "kenalan_created_idx" ON "kenalan" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "kenalan_token_idx" ON "kenalan" USING btree ("token");