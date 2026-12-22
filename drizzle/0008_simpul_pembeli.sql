CREATE TABLE "simpul_pembeli" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pembeli_id" uuid NOT NULL,
	"penyedia_id" uuid NOT NULL,
	"kebutuhan" text NOT NULL,
	"skor" smallint NOT NULL,
	"alasan" text NOT NULL,
	"status" text DEFAULT 'antrean' NOT NULL,
	"alasan_lewati" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "simpul_pembeli" ADD CONSTRAINT "simpul_pembeli_pembeli_id_pembeli_id_fk" FOREIGN KEY ("pembeli_id") REFERENCES "public"."pembeli"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "simpul_pembeli" ADD CONSTRAINT "simpul_pembeli_penyedia_id_profiles_id_fk" FOREIGN KEY ("penyedia_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "simpul_pembeli_pasangan_idx" ON "simpul_pembeli" USING btree ("pembeli_id","penyedia_id");--> statement-breakpoint
CREATE INDEX "simpul_pembeli_status_idx" ON "simpul_pembeli" USING btree ("status");