CREATE TYPE "public"."jawab_optin" AS ENUM('belum', 'mau', 'tidak');--> statement-breakpoint
CREATE TYPE "public"."status_simpul" AS ENUM('antrean', 'dilewati', 'japri', 'grup', 'bertemu', 'proposal', 'deal', 'gagal');--> statement-breakpoint
CREATE TYPE "public"."sumber" AS ENUM('121', 'isi_sendiri', 'riset', 'impor', 'coach');--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"peran" text NOT NULL,
	"isi" text NOT NULL,
	"kartu" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"jenis" text DEFAULT 'chat' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clients" (
	"profile_id" uuid PRIMARY KEY NOT NULL,
	"fee_persen" numeric(5, 2) DEFAULT '10' NOT NULL,
	"mulai" date,
	"catatan" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "links" (
	"token" text PRIMARY KEY NOT NULL,
	"jenis" text NOT NULL,
	"match_id" uuid,
	"sisi" text,
	"profile_id" uuid,
	"kolom" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"kedaluwarsa_at" timestamp with time zone NOT NULL,
	"dipakai_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"a_id" uuid NOT NULL,
	"b_id" uuid NOT NULL,
	"via_id" uuid,
	"jalur" text NOT NULL,
	"skor" smallint NOT NULL,
	"faktor" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"alasan" text NOT NULL,
	"peluang" text,
	"status" "status_simpul" DEFAULT 'antrean' NOT NULL,
	"alasan_lewati" text,
	"jawab_a" "jawab_optin" DEFAULT 'belum' NOT NULL,
	"jawab_b" "jawab_optin" DEFAULT 'belum' NOT NULL,
	"alasan_a" text,
	"alasan_b" text,
	"disetujui_at" timestamp with time zone,
	"grup_at" timestamp with time zone,
	"tanya_hasil_at" timestamp with time zone,
	"nilai" bigint,
	"fee_persen" numeric(5, 2),
	"fee_status" text,
	"fee_masuk_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" text NOT NULL,
	"bisnis" text NOT NULL,
	"industri" text,
	"sub_industri" text,
	"wa" text,
	"email" text,
	"kota" text,
	"produk" text,
	"pembeli_ideal" text,
	"b2" text,
	"wilayah" text,
	"nilai_transaksi" text,
	"sedang_mencari" text,
	"urgensi" text,
	"mitra_searah" text,
	"kenal_coach" boolean DEFAULT false NOT NULL,
	"klien" boolean DEFAULT false NOT NULL,
	"kedalaman" smallint DEFAULT 0 NOT NULL,
	"sumber" "sumber" DEFAULT 'coach' NOT NULL,
	"sumber_url" text,
	"izin_bagikan" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"asal_kolom" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"ragu" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"id_lama" text,
	"dihapus_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "question_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid,
	"oleh" text NOT NULL,
	"perubahan" text NOT NULL,
	"alasan" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kunci" text NOT NULL,
	"teks" text NOT NULL,
	"tipe" text NOT NULL,
	"opsi" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"syarat" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"kolom_profil" text,
	"urutan" integer DEFAULT 100 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "questions_kunci_unique" UNIQUE("kunci")
);
--> statement-breakpoint
CREATE TABLE "referrals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"tanggal" date NOT NULL,
	"arah" text NOT NULL,
	"deskripsi" text NOT NULL,
	"status" text DEFAULT 'diproses' NOT NULL,
	"nilai" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "research_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"jenis" text NOT NULL,
	"profile_id" uuid,
	"status" text DEFAULT 'antre' NOT NULL,
	"hasil" jsonb,
	"sumber" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"token" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"selesai_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"mulai" timestamp with time zone NOT NULL,
	"tempat" text,
	"agenda" text,
	"gcal_event_id" text,
	"pengingat_at" timestamp with time zone,
	"batal_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "score_weights" (
	"faktor" text PRIMARY KEY NOT NULL,
	"bobot" numeric(6, 3) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions_121" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"tanggal" date NOT NULL,
	"chapter" text,
	"klasifikasi" text,
	"kedalaman" smallint,
	"catatan" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"siapa_dikenal" text,
	"cocok_jadi_klien" text,
	"next_step" text,
	"sumber" text DEFAULT 'manual' NOT NULL,
	"transkrip" text,
	"id_lama" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"kunci" text PRIMARY KEY NOT NULL,
	"nilai" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clients" ADD CONSTRAINT "clients_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "links" ADD CONSTRAINT "links_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "links" ADD CONSTRAINT "links_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_a_id_profiles_id_fk" FOREIGN KEY ("a_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_b_id_profiles_id_fk" FOREIGN KEY ("b_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_via_id_profiles_id_fk" FOREIGN KEY ("via_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_log" ADD CONSTRAINT "question_log_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_jobs" ADD CONSTRAINT "research_jobs_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedules" ADD CONSTRAINT "schedules_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions_121" ADD CONSTRAINT "sessions_121_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chat_created_idx" ON "chat_messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "matches_status_idx" ON "matches" USING btree ("status");--> statement-breakpoint
CREATE INDEX "profiles_industri_idx" ON "profiles" USING btree ("industri");--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_id_lama_idx" ON "profiles" USING btree ("id_lama");--> statement-breakpoint
CREATE INDEX "s121_profile_idx" ON "sessions_121" USING btree ("profile_id");--> statement-breakpoint
CREATE INDEX "s121_tanggal_idx" ON "sessions_121" USING btree ("tanggal");