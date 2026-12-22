CREATE TABLE "koneksi_claude" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kode_hash" text NOT NULL,
	"kode_habis" timestamp with time zone NOT NULL,
	"challenge" text NOT NULL,
	"akses_hash" text,
	"akses_habis" timestamp with time zone,
	"segar_hash" text,
	"segar_habis" timestamp with time zone,
	"segar_lama" text,
	"dipakai_at" timestamp with time zone,
	"dicabut_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "koneksi_claude_kode_hash_unique" UNIQUE("kode_hash"),
	CONSTRAINT "koneksi_claude_akses_hash_unique" UNIQUE("akses_hash"),
	CONSTRAINT "koneksi_claude_segar_hash_unique" UNIQUE("segar_hash")
);
