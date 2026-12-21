CREATE TABLE "peluang" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"jenis" text NOT NULL,
	"produk" text NOT NULL,
	"alasan" text NOT NULL,
	"langkah" text,
	"skor" integer DEFAULT 50 NOT NULL,
	"status" text DEFAULT 'baru' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "peluang_cek_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "peluang" ADD CONSTRAINT "peluang_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "peluang_profile_idx" ON "peluang" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "peluang_status_idx" ON "peluang" USING btree ("status");