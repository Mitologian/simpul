CREATE TABLE "jejak" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid,
	"pembeli_id" uuid,
	"jenis" text NOT NULL,
	"judul" text NOT NULL,
	"teks" text,
	"ref_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "peluang" ADD COLUMN "penjelasan" text;--> statement-breakpoint
ALTER TABLE "jejak" ADD CONSTRAINT "jejak_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jejak" ADD CONSTRAINT "jejak_pembeli_id_pembeli_id_fk" FOREIGN KEY ("pembeli_id") REFERENCES "public"."pembeli"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "jejak_profile_idx" ON "jejak" USING btree ("profile_id","created_at");--> statement-breakpoint
CREATE INDEX "jejak_pembeli_idx" ON "jejak" USING btree ("pembeli_id");--> statement-breakpoint
CREATE INDEX "jejak_ref_idx" ON "jejak" USING btree ("ref_id");--> statement-breakpoint
INSERT INTO "jejak" ("profile_id", "jenis", "judul", "teks", "ref_id", "created_at")
SELECT "profile_id", 'peluang',
  CASE WHEN "status" IN ('dikejar', 'ditawarkan') OR ("status" = 'dilewati' AND "catatan" = 'Sudah ditawarkan') THEN 'Ditawarkan: ' WHEN "status" = 'berhasil' THEN 'Deal: ' WHEN "status" = 'gagal' THEN 'Loss: ' ELSE 'Dilewati: ' END || "produk",
  CASE WHEN "catatan" = 'Sudah ditawarkan' THEN NULL ELSE "catatan" END, "id", "updated_at"
FROM "peluang" WHERE "status" <> 'baru';--> statement-breakpoint
INSERT INTO "jejak" ("profile_id", "jenis", "judul", "ref_id", "created_at")
SELECT x."pid", 'simpul', 'Mulai dikenalkan dengan ' || p."nama" || ', ' || p."bisnis", x."id", x."disetujui_at"
FROM (SELECT "id", "a_id" AS "pid", "b_id" AS "lain", "disetujui_at" FROM "matches" UNION ALL SELECT "id", "b_id", "a_id", "disetujui_at" FROM "matches") x
JOIN "profiles" p ON p."id" = x."lain" WHERE x."disetujui_at" IS NOT NULL;--> statement-breakpoint
INSERT INTO "jejak" ("profile_id", "jenis", "judul", "teks", "ref_id", "created_at")
SELECT x."pid", 'simpul',
  CASE x."status" WHEN 'bertemu' THEN 'Sudah dikenalkan dengan ' WHEN 'proposal' THEN 'Tahap proposal dengan ' WHEN 'deal' THEN 'Deal dengan ' WHEN 'gagal' THEN 'Tidak jadi dengan ' ELSE 'Perkenalan ditutup dengan ' END || p."nama" || ', ' || p."bisnis",
  CASE WHEN x."status" = 'dilewati' THEN x."alasan_lewati" END, x."id", x."updated_at"
FROM (SELECT "id", "a_id" AS "pid", "b_id" AS "lain", "status"::text AS "status", "alasan_lewati", "disetujui_at", "updated_at" FROM "matches" UNION ALL SELECT "id", "b_id", "a_id", "status"::text, "alasan_lewati", "disetujui_at", "updated_at" FROM "matches") x
JOIN "profiles" p ON p."id" = x."lain" WHERE x."status" IN ('bertemu', 'proposal', 'deal', 'gagal') OR (x."status" = 'dilewati' AND x."disetujui_at" IS NOT NULL);
