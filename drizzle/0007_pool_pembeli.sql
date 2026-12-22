CREATE TABLE "pembeli" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" text NOT NULL,
	"perusahaan" text NOT NULL,
	"jabatan" text,
	"industri" text,
	"wa" text,
	"email" text,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"izin_bagikan" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"catatan" text,
	"sumber" text DEFAULT 'coach' NOT NULL,
	"dihapus_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "pembeli_industri_idx" ON "pembeli" USING btree ("industri");