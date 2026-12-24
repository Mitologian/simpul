import "server-only";
import { bacaSetelan } from "./setelan";
import { cache } from "react";
import { and, asc, desc, eq, gt, gte, inArray, isNull, lt, ne, sql, ilike, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema as s } from "@/db";
import { MAKS_CHAT, batasChat, potongChat } from "./chat-dasar";
import { AWAL_DISARING } from "./tinjau-dasar";
import { hariIni, seninIni } from "./format";
import { SUMBER_UPDATE } from "./sesi-dasar";

const A = alias(s.profiles, "a");
const B = alias(s.profiles, "b");
const V = alias(s.profiles, "v");

export const JALAN = ["japri", "grup", "bertemu", "proposal"] as const;

export type Simpul = Awaited<ReturnType<typeof daftarSimpul>>[number];

/** Simpul beserta profil kedua pihak dan perantara. */
export async function daftarSimpul(filter?: { status?: (typeof s.statusSimpul.enumValues)[number][]; id?: string; profileId?: string; maks?: number }) {
  const where = [];
  if (filter?.status) where.push(inArray(s.matches.status, filter.status));
  if (filter?.id) where.push(eq(s.matches.id, filter.id));
  if (filter?.profileId) where.push(or(eq(s.matches.aId, filter.profileId), eq(s.matches.bId, filter.profileId))!);
  const q = db
    .select({ m: s.matches, a: A, b: B, via: V })
    .from(s.matches)
    .innerJoin(A, eq(A.id, s.matches.aId))
    .innerJoin(B, eq(B.id, s.matches.bId))
    .leftJoin(V, eq(V.id, s.matches.viaId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(s.matches.skor), desc(s.matches.updatedAt));
  return filter?.maks ? q.limit(filter.maks) : q;
}

/** Usulan yang ditutup sistem sebelum Coach melihatnya, terbaru dulu. */
export async function simpulDisaring(maks = 20) {
  const ids = await db.select({ id: s.matches.id }).from(s.matches).where(and(eq(s.matches.status, "dilewati"), ilike(s.matches.alasanLewati, `${AWAL_DISARING}%`))).orderBy(desc(s.matches.updatedAt)).limit(maks);
  if (!ids.length) return [];
  return db.select({ m: s.matches, a: A, b: B }).from(s.matches).innerJoin(A, eq(A.id, s.matches.aId)).innerJoin(B, eq(B.id, s.matches.bId))
    .where(inArray(s.matches.id, ids.map((x) => x.id))).orderBy(desc(s.matches.updatedAt));
}

export async function satuSimpul(id: string) {
  return (await daftarSimpul({ id }))[0] ?? null;
}

/** 121 per minggu untuk n minggu terakhir, minggu ini paling akhir. */
export async function per121Mingguan(n: number) {
  const senin = seninIni();
  const awal = new Date(senin + "T00:00:00Z");
  awal.setUTCDate(awal.getUTCDate() - 7 * (n - 1));
  const rows = await db
    .select({ tanggal: s.sessions121.tanggal })
    .from(s.sessions121)
    .where(and(gte(s.sessions121.tanggal, awal.toISOString().slice(0, 10)), ne(s.sessions121.sumber, SUMBER_UPDATE)));
  const hasil = Array(n).fill(0) as number[];
  for (const r of rows) {
    const i = Math.floor((new Date(r.tanggal + "T00:00:00Z").getTime() - awal.getTime()) / (7 * 864e5));
    if (i >= 0 && i < n) hasil[i]++;
  }
  return hasil;
}

/** Angka utama dalam satu kueri. */
export const ringkasan = cache(async () => {
  const minggu = db.select({ n: sql<number>`count(*)::int` }).from(s.sessions121).where(and(gte(s.sessions121.tanggal, seninIni()), ne(s.sessions121.sumber, SUMBER_UPDATE)));
  const [r] = await db.select({
    antrean: sql<number>`(count(*) filter (where ${s.matches.status} = 'antrean'))::int`,
    introJalan: sql<number>`(count(*) filter (where ${inArray(s.matches.status, [...JALAN])}))::int`,
    feeBelum: sql<number>`coalesce(sum(coalesce(${s.matches.feeRupiah}, ${s.matches.nilai} * coalesce(${s.matches.feePersen}, 10) / 100)) filter (where ${and(eq(s.matches.status, "deal"), or(isNull(s.matches.feeStatus), eq(s.matches.feeStatus, "belum")))}), 0)::float`,
    minggu121: sql<number>`${minggu}`,
  }).from(s.matches);
  return r;
});

export const jadwalMendatang = cache(async (limit = 10) => {
  return db
    .select({ j: s.schedules, p: s.profiles })
    .from(s.schedules)
    .innerJoin(s.profiles, eq(s.profiles.id, s.schedules.profileId))
    .where(and(gte(s.schedules.mulai, sql`now() - interval '2 hours'`), isNull(s.schedules.batalAt)))
    .orderBy(asc(s.schedules.mulai))
    .limit(limit);
});

/** Semua simpul yang sedang berjalan. Dipakai beberapa bagian halaman utama, jadi cukup dibaca sekali. */
export const simpulJalan = cache(() => daftarSimpul({ status: [...JALAN] }));

/** Intro di tahap japri yang belum dijawab lebih dari `hari` hari. */
export async function introMenunggu(hari = 3) {
  const rows = (await simpulJalan()).filter((r) => r.m.status === "japri");
  const batas = Date.now() - hari * 864e5;
  return rows.filter((r) => (r.m.disetujuiAt?.getTime() ?? Date.now()) < batas && (r.m.jawabB === "belum" || (r.m.jawabB === "mau" && r.m.jawabA === "belum")));
}

export async function feeBelumMasuk() {
  const rows = await daftarSimpul({ status: ["deal"] });
  return rows.filter((r) => r.m.feeStatus !== "masuk");
}

/** Kolom inti yang masih kosong di sebuah profil. */
export const KOLOM_INTI: [keyof typeof s.profiles.$inferSelect, string][] = [
  ["produk", "Produk atau jasa"],
  ["pembeliIdeal", "Pembeli ideal"],
  ["nilaiTransaksi", "Nilai transaksi"],
  ["wilayah", "Wilayah layanan"],
  ["sedangMencari", "Sedang mencari"],
  ["urgensi", "Urgensi"],
  ["mitraSearah", "Mitra Searah"],
  ["b2", "B2B atau B2C"],
  ["industri", "Industri"],
  ["wa", "Nomor WhatsApp"],
  ["kota", "Kota"],
];
export function kolomKosong(p: typeof s.profiles.$inferSelect) {
  return KOLOM_INTI.filter(([k]) => !p[k]).map(([, l]) => l);
}

export async function sesiTerakhir(profileIds: string[]) {
  if (!profileIds.length) return new Map<string, string>();
  const rows = await db
    .select({ id: s.sessions121.profileId, t: sql<string>`max(${s.sessions121.tanggal})::text` })
    .from(s.sessions121)
    .where(inArray(s.sessions121.profileId, profileIds))
    .groupBy(s.sessions121.profileId);
  return new Map(rows.map((r) => [r.id, r.t]));
}

export type FilterNetwork = { q?: string; f?: string[]; ind?: string; ch?: string };
export const FILTER_NETWORK: [string, string][] = [
  ["bni", "BNI"],
  ["klien", "Klien"],
  ["cari", "Mencari"],
  ["lama", "Lama"],
  ["riset", "Riset AI"],
];

function syaratNetwork(f: FilterNetwork) {
  const w = [isNull(s.profiles.dihapusAt)];
  if (f.q) {
    const q = `%${f.q}%`;
    w.push(or(ilike(s.profiles.nama, q), ilike(s.profiles.bisnis, q), ilike(s.profiles.produk, q), ilike(s.profiles.subIndustri, q), ilike(s.profiles.sedangMencari, q))!);
  }
  if (f.ind) w.push(eq(s.profiles.industri, f.ind));
  const fl = f.f ?? [];
  if (fl.includes("klien")) w.push(eq(s.profiles.klien, true));
  if (fl.includes("kenal")) w.push(eq(s.profiles.kenalCoach, true));
  if (fl.includes("riset")) w.push(eq(s.profiles.kenalCoach, false));
  if (fl.includes("bni")) w.push(sql`(${s.profiles.data}->>'bni' = 'true' or coalesce(${s.profiles.data}->>'chapter', '') <> '')`);
  if (f.ch) w.push(sql`lower(${s.profiles.data}->>'chapter') = ${f.ch.toLowerCase()}`);
  if (fl.includes("cari")) w.push(sql`coalesce(${s.profiles.sedangMencari}, '') <> ''`);
  if (fl.includes("lama"))
    w.push(sql`${s.profiles.kenalCoach} and coalesce((select max(tanggal) from sessions_121 x where x.profile_id = ${s.profiles.id}), '1900-01-01') < (now() - interval '90 days')::date`);
  return and(...w);
}

/** Network: hanya mengembalikan data kalau ada filter atau pencarian (dipakai asisten). */
export async function cariNetwork(f: FilterNetwork) {
  const rows = await db.select().from(s.profiles).where(syaratNetwork(f)).orderBy(asc(s.profiles.nama)).limit(300);
  const last = await sesiTerakhir(rows.map((r) => r.id));
  return rows.map((p) => ({ p, last: last.get(p.id) ?? null }));
}

export const URUTAN_NETWORK = [["terbaru", "Terbaru"], ["lama", "Terlama"], ["nama", "Nama A-Z"]] as const;
export const PER_HALAMAN = 20;

/** Network per halaman (20 nama), dengan urutan. "Terbaru" = 121 terakhir, lalu terakhir diubah. */
export async function halamanNetwork(f: FilterNetwork, urut: string, hal: number) {
  const w = syaratNetwork(f);
  const terakhir = sql`coalesce((select max(tanggal) from sessions_121 x where x.profile_id = ${s.profiles.id}), ${s.profiles.updatedAt}::date)`;
  const order = urut === "nama" ? [asc(s.profiles.nama)] : urut === "lama" ? [asc(terakhir), asc(s.profiles.nama)] : [desc(terakhir), asc(s.profiles.nama)];
  const diminta = Math.max(1, Math.floor(hal) || 1);
  const ambil = (h: number) => db.select({ p: s.profiles, last: sql<string | null>`(select max(tanggal)::text from sessions_121 x where x.profile_id = ${s.profiles.id})` })
    .from(s.profiles).where(w).orderBy(...order).limit(PER_HALAMAN).offset((h - 1) * PER_HALAMAN);
  const [[c], awal] = await Promise.all([db.select({ n: sql<number>`count(*)::int` }).from(s.profiles).where(w), ambil(diminta)]);
  const total = c?.n ?? 0;
  const maks = Math.max(1, Math.ceil(total / PER_HALAMAN));
  // Nomor halaman di luar batas (misalnya setelah disaring): tampilkan halaman terakhir.
  const h = Math.min(diminta, maks);
  return { baris: h === diminta ? awal : await ambil(h), total, halaman: h, maks };
}

export async function daftarChapter() {
  const r = await db.execute(sql`select distinct data->>'chapter' as c from profiles where dihapus_at is null and coalesce(data->>'chapter', '') <> '' order by 1`);
  return (r as unknown as { c: string }[]).map((x) => x.c);
}

export async function daftarIndustri() {
  const rows = await db.selectDistinct({ i: s.profiles.industri }).from(s.profiles).where(isNull(s.profiles.dihapusAt));
  return rows.map((r) => r.i).filter(Boolean).sort() as string[];
}

export async function jumlahProfil() {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(s.profiles).where(isNull(s.profiles.dihapusAt));
  return r?.n ?? 0;
}

/** Kapan Coach terakhir menekan "Chat baru". */
export async function chatMulai(): Promise<string | null> {
  const v = await bacaSetelan("chat_mulai");
  return typeof v === "string" ? v : null;
}

/** Percakapan Coach dengan asisten. `lama` = berapa pesan lama yang ikut dibuka. */
export async function chatTampil(lama: number) {
  const [mulai, baris] = await Promise.all([
    chatMulai(),
    db.select().from(s.chatMessages).where(eq(s.chatMessages.jenis, "chat")).orderBy(desc(s.chatMessages.createdAt)).limit(MAKS_CHAT + lama + 1),
  ]);
  return potongChat(baris, batasChat(mulai, new Date()), lama);
}

/** Kabar untuk Ringkasan: laporan pagi hari ini, bahan BNI minggu ini, dan pemberitahuan 7 hari terakhir. */
export async function kabarTerbaru() {
  const sejak = new Date(Date.now() - 7 * 864e5);
  const rows = await db.select().from(s.chatMessages)
    .where(and(inArray(s.chatMessages.jenis, ["laporan_pagi", "bni_mingguan", "pengingat"]), gt(s.chatMessages.createdAt, sejak)))
    .orderBy(desc(s.chatMessages.createdAt)).limit(60);
  const pagi = rows.find((x) => x.jenis === "laporan_pagi");
  return {
    pagi: pagi && hariIni(pagi.createdAt) === hariIni() ? pagi : null,
    bni: rows.find((x) => x.jenis === "bni_mingguan") ?? null,
    kabar: rows.filter((x) => x.jenis === "pengingat").slice(0, 3),
  };
}

export async function referralList() {
  return db
    .select({ r: s.referrals, p: s.profiles })
    .from(s.referrals)
    .innerJoin(s.profiles, eq(s.profiles.id, s.referrals.profileId))
    .orderBy(desc(s.referrals.tanggal));
}

export async function catatanTerakhir(limit = 30) {
  return db
    .select({ c: s.sessions121, p: s.profiles })
    .from(s.sessions121)
    .innerJoin(s.profiles, eq(s.profiles.id, s.sessions121.profileId))
    .where(isNull(s.profiles.dihapusAt))
    .orderBy(desc(s.sessions121.tanggal), desc(s.sessions121.createdAt))
    .limit(limit);
}

/** Orang yang dikenal tapi sudah lama tidak 121, untuk saran tindak lanjut. */
export async function lamaTidakDisapa(limit = 6) {
  return (await cariNetwork({ f: ["lama"] })).slice(0, limit);
}



/** Langkah berikutnya yang masih terbuka, satu per orang. 121 baru menggantikan yang lama;
    obrolan di luar 121 tanpa langkah baru tidak menghapus langkah yang sudah ada. */
export async function langkahTerbuka(limit = 20) {
  const rows = await db.selectDistinctOn([s.sessions121.profileId], { c: s.sessions121, p: s.profiles }).from(s.sessions121)
    .innerJoin(s.profiles, eq(s.profiles.id, s.sessions121.profileId))
    .where(and(isNull(s.profiles.dihapusAt), sql`not (${s.sessions121.sumber} = ${SUMBER_UPDATE} and ${s.sessions121.nextStep} is null and ${s.sessions121.catatan}->>'selesai' is null)`))
    .orderBy(s.sessions121.profileId, desc(s.sessions121.tanggal), desc(s.sessions121.createdAt));
  return rows.filter((x) => x.c.nextStep).sort((a, b) => b.c.tanggal.localeCompare(a.c.tanggal)).slice(0, limit);
}

/** Jadwal 121 yang sudah lewat (14 hari terakhir) tapi belum ada catatannya. */
export async function jadwalBelumDicatat() {
  return db.select({ j: s.schedules, p: s.profiles }).from(s.schedules).innerJoin(s.profiles, eq(s.profiles.id, s.schedules.profileId))
    .where(and(isNull(s.schedules.batalAt), isNull(s.profiles.dihapusAt), lt(s.schedules.mulai, new Date()), gte(s.schedules.mulai, new Date(Date.now() - 14 * 864e5)),
      sql`not exists (select 1 from sessions_121 x where x.profile_id = ${s.schedules.profileId} and x.sumber <> ${SUMBER_UPDATE} and x.tanggal >= (${s.schedules.mulai} at time zone 'Asia/Jakarta')::date)`))
    .orderBy(desc(s.schedules.mulai));
}
