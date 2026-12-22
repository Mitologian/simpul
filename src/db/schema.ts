import {
  pgTable, uuid, text, boolean, integer, smallint, bigint, numeric, date,
  timestamp, jsonb, index, uniqueIndex, pgEnum,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true });
const created = () => ts("created_at").defaultNow().notNull();
const updated = () => ts("updated_at").defaultNow().notNull();

/** Asal data sebuah kolom atau profil. */
export const sumberEnum = pgEnum("sumber", ["121", "isi_sendiri", "riset", "impor", "coach"]);

/**
 * Satu profil per bisnis. Dua label status: kenal Coach atau belum, klien atau bukan.
 * Kolom inti dipakai pencocokan. Jawaban form lain masuk ke `data`.
 */
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  nama: text("nama").notNull(),
  bisnis: text("bisnis").notNull(),
  industri: text("industri"),
  subIndustri: text("sub_industri"),
  wa: text("wa"),
  email: text("email"),
  kota: text("kota"),
  produk: text("produk"),
  pembeliIdeal: text("pembeli_ideal"),
  b2: text("b2"), // "B2B" | "B2C" | "keduanya"
  wilayah: text("wilayah"),
  nilaiTransaksi: text("nilai_transaksi"),
  sedangMencari: text("sedang_mencari"),
  urgensi: text("urgensi"),
  mitraSearah: text("mitra_searah"),
  kenalCoach: boolean("kenal_coach").default(false).notNull(),
  klien: boolean("klien").default(false).notNull(),
  /** 0 belum kenal, 1 kenal, 2 paham, 3 referral (skala 121 Notebook). */
  kedalaman: smallint("kedalaman").default(0).notNull(),
  sumber: sumberEnum("sumber").default("coach").notNull(),
  sumberUrl: text("sumber_url"),
  /** Bagian profil yang boleh ditunjukkan ke calon kenalan. */
  izinBagikan: jsonb("izin_bagikan").$type<string[]>().default([]).notNull(),
  /** Jawaban form lain, per kunci pertanyaan. */
  data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
  /** Asal tiap kolom: { kolom: "121" | "isi_sendiri" | ... }. */
  asalKolom: jsonb("asal_kolom").$type<Record<string, string>>().default({}).notNull(),
  /** Kolom yang AI ragukan, menunggu dicek Coach. */
  ragu: jsonb("ragu").$type<string[]>().default([]).notNull(),
  idLama: text("id_lama"), // pid dari 121 Notebook
  /** Terakhir dinilai AI untuk peluang bisnis Coach. */
  peluangCekAt: ts("peluang_cek_at"),
  dihapusAt: ts("dihapus_at"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [
  index("profiles_industri_idx").on(t.industri),
  uniqueIndex("profiles_id_lama_idx").on(t.idLama),
]);

/** Klien Coach dan kesepakatan fee (Coach = agen sales untuk penjual). */
export const clients = pgTable("clients", {
  profileId: uuid("profile_id").primaryKey().references(() => profiles.id),
  feePersen: numeric("fee_persen", { precision: 5, scale: 2 }).default("10").notNull(),
  mulai: date("mulai"),
  catatan: text("catatan"),
  createdAt: created(),
});

/** Satu baris per sesi 121. Sama dengan tab Sessions di 121 Notebook. */
export const sessions121 = pgTable("sessions_121", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id").notNull().references(() => profiles.id),
  tanggal: date("tanggal").notNull(),
  chapter: text("chapter"),
  klasifikasi: text("klasifikasi"),
  kedalaman: smallint("kedalaman"),
  /** bread, cheese, meat, trigger, sphere, klien, good, bad, notes dan isian lain. */
  catatan: jsonb("catatan").$type<Record<string, string>>().default({}).notNull(),
  siapaDikenal: text("siapa_dikenal"),
  cocokJadiKlien: text("cocok_jadi_klien"), // ya | mungkin | tidak
  nextStep: text("next_step"),
  sumber: text("sumber").default("manual").notNull(), // brief | rekam | zoom | manual | impor
  transkrip: text("transkrip"),
  idLama: text("id_lama"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [index("s121_profile_idx").on(t.profileId), index("s121_tanggal_idx").on(t.tanggal), uniqueIndex("s121_id_lama_idx").on(t.idLama)]);

export const schedules = pgTable("schedules", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id").notNull().references(() => profiles.id),
  mulai: ts("mulai").notNull(),
  tempat: text("tempat"),
  agenda: text("agenda"),
  gcalEventId: text("gcal_event_id"),
  pengingatAt: ts("pengingat_at"),
  batalAt: ts("batal_at"),
  selesaiAt: ts("selesai_at"),
  idLama: text("id_lama"),
  createdAt: created(),
}, (t) => [uniqueIndex("schedules_id_lama_idx").on(t.idLama)]);

/** Referral pribadi dan Givers Gain (gratis). Intro berbayar ada di `matches`. */
export const referrals = pgTable("referrals", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id").notNull().references(() => profiles.id),
  tanggal: date("tanggal").notNull(),
  arah: text("arah").notNull(), // masuk | keluar
  deskripsi: text("deskripsi").notNull(),
  status: text("status").default("diproses").notNull(), // diproses | jadi | gagal
  nilai: bigint("nilai", { mode: "number" }),
  /** Tingkat rujukan 1 (nama saja) sampai 5 (diperkenalkan langsung), Networking Like a Pro. */
  tingkat: smallint("tingkat"),
  /** Sudah berterima kasih dan mengabari hasil ke perujuk. */
  terimaKasihAt: ts("terima_kasih_at"),
  idLama: text("id_lama"),
  createdAt: created(),
}, (t) => [uniqueIndex("referrals_id_lama_idx").on(t.idLama)]);

export const statusSimpul = pgEnum("status_simpul", [
  "antrean", "dilewati", "japri", "grup", "bertemu", "proposal", "deal", "gagal",
]);
export const jawabOptin = pgEnum("jawab_optin", ["belum", "mau", "tidak"]);

/**
 * Simpul = pasangan yang diajukan AI. `a` = pihak penjual (biasanya klien Coach),
 * `b` = pihak pembeli. Japri dikirim ke pembeli dulu, lalu ke penjual setelah pembeli mau.
 */
export const matches = pgTable("matches", {
  id: uuid("id").primaryKey().defaultRandom(),
  aId: uuid("a_id").notNull().references(() => profiles.id),
  bId: uuid("b_id").notNull().references(() => profiles.id),
  viaId: uuid("via_id").references(() => profiles.id),
  jalur: text("jalur").notNull(), // cocok_langsung | sinyal_beli | mitra_searah | influencer | jalur_hangat
  skor: smallint("skor").notNull(),
  faktor: jsonb("faktor").$type<Record<string, number>>().default({}).notNull(),
  alasan: text("alasan").notNull(),
  peluang: text("peluang"),
  status: statusSimpul("status").default("antrean").notNull(),
  alasanLewati: text("alasan_lewati"),
  jawabA: jawabOptin("jawab_a").default("belum").notNull(),
  jawabB: jawabOptin("jawab_b").default("belum").notNull(),
  alasanA: text("alasan_a"),
  alasanB: text("alasan_b"),
  disetujuiAt: ts("disetujui_at"),
  grupAt: ts("grup_at"),
  tanyaHasilAt: ts("tanya_hasil_at"),
  nilai: bigint("nilai", { mode: "number" }),
  feePersen: numeric("fee_persen", { precision: 5, scale: 2 }),
  /** Fee tetap dalam rupiah. Kalau ada, dipakai menggantikan persen. */
  feeRupiah: bigint("fee_rupiah", { mode: "number" }),
  feeStatus: text("fee_status"), // belum | masuk
  feeMasukAt: ts("fee_masuk_at"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [index("matches_status_idx").on(t.status)]);

/** Link sekali pakai tanpa login: opt-in perkenalan atau isi profil sendiri. */
export const links = pgTable("links", {
  token: text("token").primaryKey(),
  jenis: text("jenis").notNull(), // optin | isi | koneksi (halaman pribadi, alamat tetap)
  matchId: uuid("match_id").references(() => matches.id),
  sisi: text("sisi"), // a | b (untuk optin)
  profileId: uuid("profile_id").references(() => profiles.id),
  /** Untuk link isi: hanya kolom ini yang ditanyakan. Kosong = form lengkap. */
  kolom: jsonb("kolom").$type<string[]>().default([]).notNull(),
  kedaluwarsaAt: ts("kedaluwarsa_at").notNull(),
  dipakaiAt: ts("dipakai_at"),
  createdAt: created(),
});

/** Bank pertanyaan form adaptif. AI boleh mengubah langsung, perubahan dicatat. */
export const questions = pgTable("questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  kunci: text("kunci").notNull().unique(),
  teks: text("teks").notNull(),
  tipe: text("tipe").notNull(), // swipe | pilihan | urut | skor | teks
  opsi: jsonb("opsi").$type<string[]>().default([]).notNull(),
  /** Muncul jika: { industri?: string[], klien?: boolean, jawaban?: {kunci: nilai} } */
  syarat: jsonb("syarat").$type<Record<string, unknown>>().default({}).notNull(),
  kolomProfil: text("kolom_profil"), // kolom profil yang diisi jawaban ini
  urutan: integer("urutan").default(100).notNull(),
  aktif: boolean("aktif").default(true).notNull(),
  updatedAt: updated(),
});

export const questionLog = pgTable("question_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  questionId: uuid("question_id").references(() => questions.id),
  oleh: text("oleh").notNull(), // ai | coach
  perubahan: text("perubahan").notNull(),
  alasan: text("alasan"),
  createdAt: created(),
});

/** Percakapan Coach dengan asisten. `kartu` = kartu aksi di dalam pesan. */
export const chatMessages = pgTable("chat_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  peran: text("peran").notNull(), // coach | asisten
  isi: text("isi").notNull(),
  kartu: jsonb("kartu").$type<unknown[]>().default([]).notNull(),
  jenis: text("jenis").default("chat").notNull(), // chat | laporan_pagi | pengingat
  /** File yang dilampirkan Coach, sudah berupa teks (dibaca di browser). */
  lampiran: jsonb("lampiran").$type<{ nama: string; teks: string }>(),
  createdAt: created(),
}, (t) => [index("chat_created_idx").on(t.createdAt)]);

/** Riset AI: melengkapi profil, mencari prospek, memantau sinyal beli. */
export const researchJobs = pgTable("research_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  jenis: text("jenis").notNull(), // lengkapi | prospek | sinyal
  profileId: uuid("profile_id").references(() => profiles.id),
  status: text("status").default("antre").notNull(), // antre | jalan | selesai | gagal
  hasil: jsonb("hasil"),
  sumber: jsonb("sumber").$type<string[]>().default([]).notNull(),
  token: integer("token"),
  createdAt: created(),
  selesaiAt: ts("selesai_at"),
});

/** Bobot faktor skor. Bergeser setelah data deal cukup. */
export const scoreWeights = pgTable("score_weights", {
  faktor: text("faktor").primaryKey(),
  bobot: numeric("bobot", { precision: 6, scale: 3 }).notNull(),
  updatedAt: updated(),
});

export const settings = pgTable("settings", {
  kunci: text("kunci").primaryKey(),
  nilai: jsonb("nilai").notNull(),
  updatedAt: updated(),
});

/** Peluang bisnis untuk Coach sendiri: jual layanan Coach, kolaborasi, atau pintu referral. */
export const peluang = pgTable("peluang", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id").notNull().references(() => profiles.id),
  jenis: text("jenis").notNull(), // "jual" | "kolaborasi" | "referral"
  produk: text("produk").notNull(),
  alasan: text("alasan").notNull(),
  langkah: text("langkah"),
  skor: integer("skor").default(50).notNull(),
  status: text("status").default("baru").notNull(), // baru | dikejar | ditawarkan | berhasil | gagal | dilewati
  /** Alasan Coach saat melewati, dipakai AI untuk belajar. */
  catatan: text("catatan"),
  /** Penjelasan bebas Coach saat Deal atau Loss. */
  penjelasan: text("penjelasan"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [index("peluang_profile_idx").on(t.profileId), index("peluang_status_idx").on(t.status)]);

/** Janji Coach dari 121 (kirim materi, kenalkan orang) dan hasil yang menggantung ("nanti dikabari"). */
export const janji = pgTable("janji", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id").notNull().references(() => profiles.id),
  sesiId: uuid("sesi_id").references(() => sessions121.id),
  jenis: text("jenis").default("janji").notNull(), // janji | gantung
  teks: text("teks").notNull(),
  batas: date("batas").notNull(),
  selesaiAt: ts("selesai_at"),
  createdAt: created(),
}, (t) => [index("janji_profile_idx").on(t.profileId), index("janji_terbuka_idx").on(t.selesaiAt)]);

/** Bekal sebelum 121, disusun AI dan disimpan supaya tidak dibuat ulang setiap dibuka. */
export const bekal = pgTable("bekal", {
  profileId: uuid("profile_id").primaryKey().references(() => profiles.id),
  isi: jsonb("isi").notNull(),
  createdAt: created(),
});

/**
 * Pool pembeli korporat (HRD, procurement, klien Coach). Terpisah dari `profiles`:
 * hanya sisi pembeli, form pendek, tidak ikut pencocokan antar Network.
 */
export const pembeli = pgTable("pembeli", {
  id: uuid("id").primaryKey().defaultRandom(),
  nama: text("nama").notNull(),
  perusahaan: text("perusahaan").notNull(),
  jabatan: text("jabatan"),
  industri: text("industri"),
  wa: text("wa"),
  email: text("email"),
  /** Jawaban form lain per kunci pertanyaan: ukuran, sedang, rutin, akan, anggaran, dst. */
  data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
  izinBagikan: jsonb("izin_bagikan").$type<string[]>().default([]).notNull(),
  catatan: text("catatan"),
  sumber: text("sumber").default("coach").notNull(), // "coach" | "isi_sendiri"
  dihapusAt: ts("dihapus_at"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [index("pembeli_industri_idx").on(t.industri)]);

/** Usulan simpul dari pool pembeli ke penyedia di Network. Terpisah dari `matches` (antar profil). */
export const simpulPembeli = pgTable("simpul_pembeli", {
  id: uuid("id").primaryKey().defaultRandom(),
  pembeliId: uuid("pembeli_id").notNull().references(() => pembeli.id),
  penyediaId: uuid("penyedia_id").notNull().references(() => profiles.id),
  /** Kebutuhan pembeli yang dilayani penyedia ini. */
  kebutuhan: text("kebutuhan").notNull(),
  skor: smallint("skor").notNull(),
  alasan: text("alasan").notNull(),
  /** antrean | dikejar | dikenalkan | deal | gagal | dilewati */
  status: text("status").default("antrean").notNull(),
  alasanLewati: text("alasan_lewati"),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [
  uniqueIndex("simpul_pembeli_pasangan_idx").on(t.pembeliId, t.penyediaId),
  index("simpul_pembeli_status_idx").on(t.status),
]);

/** Orang yang mengisi kartu nama digital (/hi). Mencatat asal, tujuan, dan link "Giliran Anda". */
export const kenalan = pgTable("kenalan", {
  id: uuid("id").primaryKey().defaultRandom(),
  nama: text("nama").notNull(),
  wa: text("wa").notNull(), // sudah rapi: 62...
  bisnis: text("bisnis").default("").notNull(),
  asal: text("asal").notNull(), // "bni" | "pemilik" | "perusahaan" | "lain"
  chapter: text("chapter"),
  profileId: uuid("profile_id").references(() => profiles.id),
  pembeliId: uuid("pembeli_id").references(() => pembeli.id),
  /** Nomor sudah ada di Simpul sebelum orang ini mengisi. Data lama tidak boleh ditimpa lewat link. */
  lama: boolean("lama").default(false).notNull(),
  token: text("token"),
  status: text("status").default("masuk").notNull(), // "masuk" | "pilah" | "abaikan"
  createdAt: created(),
}, (t) => [index("kenalan_created_idx").on(t.createdAt), index("kenalan_token_idx").on(t.token)]);

/** Foto kartu nama yang diunggah Coach dari Profil saya, sudah dikecilkan di browser. */
export const kartuFoto = pgTable("kartu_foto", {
  id: uuid("id").primaryKey().defaultRandom(),
  mime: text("mime").notNull(),
  isi: text("isi").notNull(), // base64
  createdAt: created(),
});

/** Izin Claude membuka Network. Hanya sidik (hash) kode dan token yang disimpan. */
export const koneksiClaude = pgTable("koneksi_claude", {
  id: uuid("id").primaryKey().defaultRandom(),
  kodeHash: text("kode_hash").notNull().unique(),
  kodeHabis: ts("kode_habis").notNull(),
  challenge: text("challenge").notNull(),
  aksesHash: text("akses_hash").unique(),
  aksesHabis: ts("akses_habis"),
  segarHash: text("segar_hash").unique(),
  segarHabis: ts("segar_habis"),
  /** Token penyegar sebelumnya, untuk mendeteksi token curian. */
  segarLama: text("segar_lama"),
  dipakaiAt: ts("dipakai_at"),
  dicabutAt: ts("dicabut_at"),
  createdAt: created(),
});

/**
 * Jejak aksi yang tidak punya tabel sendiri (status peluang, perkenalan, perubahan data).
 * Pertemuan, jadwal, janji, dan referral dibaca langsung dari tabelnya supaya tidak tercatat dua kali.
 */
export const jejak = pgTable("jejak", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id").references(() => profiles.id),
  pembeliId: uuid("pembeli_id").references(() => pembeli.id),
  jenis: text("jenis").notNull(), // peluang | simpul | profil | langkah
  judul: text("judul").notNull(),
  teks: text("teks"),
  /** id peluang, simpul, atau simpul pembeli asalnya. */
  refId: uuid("ref_id"),
  createdAt: created(),
}, (t) => [index("jejak_profile_idx").on(t.profileId, t.createdAt), index("jejak_pembeli_idx").on(t.pembeliId), index("jejak_ref_idx").on(t.refId)]);
