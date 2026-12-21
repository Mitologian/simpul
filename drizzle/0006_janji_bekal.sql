CREATE TABLE "bekal" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"isi" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "janji" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"sesi_id" uuid,
	"jenis" text DEFAULT 'janji' NOT NULL,
	"teks" text NOT NULL,
	"batas" date NOT NULL,
	"selesai_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "referrals" ADD COLUMN "tingkat" smallint;--> statement-breakpoint
ALTER TABLE "referrals" ADD COLUMN "terima_kasih_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bekal" ADD CONSTRAINT "bekal_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "janji" ADD CONSTRAINT "janji_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "janji" ADD CONSTRAINT "janji_sesi_id_sessions_121_id_fk" FOREIGN KEY ("sesi_id") REFERENCES "public"."sessions_121"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "janji_profile_idx" ON "janji" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "janji_terbuka_idx" ON "janji" USING btree ("selesai_at");