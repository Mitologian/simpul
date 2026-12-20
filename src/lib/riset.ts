import "server-only";
import { and, asc, desc, eq, gte, ilike, isNull, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { aiAktif, bacaJSON, tanya } from "./ai";
import { KOLOM_INTI, kolomKosong } from "./data";
import { BIDANG } from "./form";
import { hariIni } from "./format";

/**
 * Riset AI dari internet. Pencarian lewat Tavily (TAVILY_API_KEY), penalaran lewat model AI terpilih.
 * Aturan Konsep v2: hanya data bisnis publik, sumber dicatat, tidak dihubungi massal.
 */

type HasilCari = { title: string; url: string; content: string };
export const risetAktif = () => Boolean(process.env.TAVILY_API_KEY) && aiAktif();
const SINYAL = ["Buka cabang", "Menang tender", "Rekrutmen besar", "Renovasi", "Ganti manajemen", "Dapat pendanaan"];

export async function cariWeb(query: string, topik: "general" | "news" = "general"): Promise<HasilCari[]> {
  const r = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
    body: JSON.stringify({ query, topic: topik, search_depth: "basic", max_results: 6, ...(topik === "general" ? { country: "indonesia" } : { time_range: "month" }) }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`Pencarian gagal (${r.status})`);
  const j = (await r.json()) as { results?: HasilCari[] };
  return (j.results ?? []).map((x) => ({ title: x.title, url: x.url, content: (x.content ?? "").slice(0, 1200) }));
}

const bahan = (h: HasilCari[]) => h.map((x, i) => `[${i + 1}] ${x.title}\n${x.url}\n${x.content}`).join("\n\n");
const PEMICU = /cabang|ekspansi|buka|rekrut|lowongan|tender|lelang|renovasi|pindah|pendanaan|investasi|kantor baru|gerai baru/;
const ATURAN = "Hanya pakai informasi dari hasil pencarian di bawah. Hanya data bisnis yang terbuka untuk umum, tanpa data pribadi (nomor HP pribadi, alamat rumah, agama, kesehatan). Jangan mengarang. Bahasa Indonesia, tanpa em dash. Balas JSON saja.";

async function catatJob(jenis: string, profileId: string | null, kerja: () => Promise<{ hasil: unknown; sumber: string[] }>) {
  const [job] = await db.insert(s.researchJobs).values({ jenis, profileId, status: "jalan" }).returning({ id: s.researchJobs.id });
  try {
    const r = await kerja();
    await db.update(s.researchJobs).set({ status: "selesai", hasil: r.hasil, sumber: r.sumber, selesaiAt: new Date() }).where(eq(s.researchJobs.id, job.id));
    return r.hasil;
  } catch (e) {
    await db.update(s.researchJobs).set({ status: "gagal", hasil: { galat: e instanceof Error ? e.message : String(e) }, selesaiAt: new Date() }).where(eq(s.researchJobs.id, job.id));
    return null;
  }
}

/** Lengkapi profil yang masih banyak kosong. Isian riset ditandai ragu supaya Coach cek. */
export async function lengkapiProfil(p: typeof s.profiles.$inferSelect) {
  return catatJob("lengkapi", p.id, async () => {
    const semua = await cariWeb(`${p.bisnis} ${p.kota ?? ""} ${p.subIndustri ?? p.industri ?? ""}`.trim());
    // Tanpa hasil yang menyebut nama bisnisnya, AI tidak dipanggil.
    const h = semua.filter((x) => `${x.title} ${x.content}`.toLowerCase().includes(p.bisnis.toLowerCase()));
    if (!h.length) return { hasil: { kosong: true, tanpaAI: true }, sumber: [] };
    const j = await tanya({
      sistem: `Kamu meriset profil bisnis ${p.bisnis}. ${ATURAN}`,
      riwayat: [{ peran: "coach", isi: `Isi JSON: {"cocok": true|false (apakah hasil benar-benar tentang bisnis ini), "situs": "", "linkedin": "", "lama_usaha": "", "ukuran": "", "berita_terbaru": "", "produk": "", "wilayah": "", "industri": "salah satu: ${Object.keys(BIDANG).join(", ")}", "sumber": ["url yang dipakai"]}\n\nHasil pencarian:\n${bahan(h)}` }],
      json: true,
    });
    const o = bacaJSON<Record<string, unknown>>(j?.teks ?? "") ?? {};
    const urlSah = new Set(h.map((x) => x.url));
    const sumber = (Array.isArray(o.sumber) ? o.sumber.map(String) : []).filter((u) => urlSah.has(u));
    if (o.cocok !== true || !sumber.length) return { hasil: { cocok: false }, sumber };
    const teks = (k: string) => (typeof o[k] === "string" ? (o[k] as string).trim().slice(0, 300) : "");
    const isi: Record<string, string> = {};
    if (!p.produk && teks("produk")) isi.produk = teks("produk");
    if (!p.wilayah && teks("wilayah")) isi.wilayah = teks("wilayah");
    if (!p.industri && Object.keys(BIDANG).includes(teks("industri"))) isi.industri = teks("industri");
    const riset = { situs: teks("situs"), linkedin: teks("linkedin"), lama_usaha: teks("lama_usaha"), ukuran: teks("ukuran"), berita_terbaru: teks("berita_terbaru"), sumber, tanggal: hariIni() };
    await db.update(s.profiles).set({
      ...isi,
      data: { ...p.data, riset },
      asalKolom: { ...p.asalKolom, ...Object.fromEntries(Object.keys(isi).map((k) => [k, "riset"])) },
      ragu: [...new Set([...p.ragu, ...Object.keys(isi)])],
      updatedAt: new Date(),
    }).where(eq(s.profiles.id, p.id));
    return { hasil: { isi, riset }, sumber };
  });
}

/** Cari calon pembeli baru dari luar jaringan untuk seorang klien. */
export async function cariProspek(klien: typeof s.profiles.$inferSelect) {
  return catatJob("prospek", klien.id, async () => {
    const target = klien.pembeliIdeal ?? klien.subIndustri ?? "";
    const wilayah = (klien.wilayah ?? "Jakarta").split(",")[0];
    const h = await cariWeb(`${target} baru buka atau ekspansi ${wilayah} ${new Date().getFullYear()}`, "news");
    if (!h.length) return { hasil: { prospek: [] }, sumber: [] };
    const j = await tanya({
      sistem: `Kamu mencari calon pembeli untuk ${klien.bisnis} (${klien.produk ?? klien.subIndustri ?? ""}). Pembeli idealnya: ${target}. ${ATURAN}`,
      riwayat: [{ peran: "coach", isi: `Daftar maksimal 5 bisnis nyata dari hasil di bawah yang cocok jadi pembeli. JSON: {"prospek": [{"bisnis": "", "industri": "salah satu: ${Object.keys(BIDANG).join(", ")}", "sub_industri": "", "kota": "", "alasan": "kenapa cocok, satu kalimat", "sinyal": "salah satu: ${SINYAL.join(", ")} atau kosong", "sumber": "url"}]}\n\nHasil pencarian:\n${bahan(h)}` }],
      json: true,
    });
    const o = bacaJSON<{ prospek?: Record<string, string>[] }>(j?.teks ?? "") ?? {};
    const urlSah = new Set(h.map((x) => x.url));
    const baru: string[] = [];
    for (const x of (o.prospek ?? []).slice(0, 5)) {
      const bisnis = String(x.bisnis ?? "").trim().slice(0, 120);
      if (!bisnis || !urlSah.has(String(x.sumber))) continue;
      const ada = await db.select({ id: s.profiles.id }).from(s.profiles).where(ilike(s.profiles.bisnis, bisnis)).limit(1);
      if (ada.length) continue;
      const sinyal = SINYAL.includes(String(x.sinyal)) ? [String(x.sinyal)] : [];
      await db.insert(s.profiles).values({
        nama: `(pemilik belum diketahui)`,
        bisnis,
        industri: Object.keys(BIDANG).includes(String(x.industri)) ? String(x.industri) : null,
        subIndustri: String(x.sub_industri ?? "").slice(0, 80) || null,
        kota: String(x.kota ?? "").slice(0, 80) || null,
        sumber: "riset",
        sumberUrl: String(x.sumber),
        kenalCoach: false,
        data: { riset: { alasan: String(x.alasan ?? "").slice(0, 300), untuk: klien.id, tanggal: hariIni() }, sinyal_terdeteksi: sinyal },
        asalKolom: { bisnis: "riset", industri: "riset", subIndustri: "riset", kota: "riset" },
      });
      baru.push(bisnis);
    }
    return { hasil: { prospek: baru }, sumber: [...urlSah] };
  });
}

/** Pantau sinyal beli (buka cabang, tender, rekrutmen besar) di berita. */
export async function pantauSinyal(p: typeof s.profiles.$inferSelect) {
  return catatJob("sinyal", p.id, async () => {
    const semua = await cariWeb(`"${p.bisnis}" cabang baru OR ekspansi OR rekrutmen OR tender OR renovasi`, "news");
    // Saring dengan kode dulu: hanya berita yang menyebut nama bisnis dan kata pemicu yang dikirim ke AI.
    const nama = p.bisnis.toLowerCase();
    const h = semua.filter((x) => { const t = `${x.title} ${x.content}`.toLowerCase(); return t.includes(nama) && PEMICU.test(t); });
    if (!h.length) return { hasil: { sinyal: [], tanpaAI: true }, sumber: [] };
    const j = await tanya({
      sistem: `Kamu memantau berita tentang ${p.bisnis}. ${ATURAN}`,
      riwayat: [{ peran: "coach", isi: `Apakah ada sinyal berikut yang jelas tentang ${p.bisnis} (bukan bisnis lain)? Pilihan: ${SINYAL.join(", ")}. JSON: {"sinyal": [], "ringkas": "satu kalimat", "sumber": ["url"]}\n\nHasil pencarian:\n${bahan(h)}` }],
      json: true,
    });
    const o = bacaJSON<{ sinyal?: string[]; ringkas?: string; sumber?: string[] }>(j?.teks ?? "") ?? {};
    const urlSah = new Set(h.map((x) => x.url));
    const sumber = (o.sumber ?? []).filter((u) => urlSah.has(u));
    const sinyal = (o.sinyal ?? []).filter((x) => SINYAL.includes(x));
    if (sinyal.length && sumber.length) {
      await db.update(s.profiles).set({ data: { ...p.data, sinyal_terdeteksi: sinyal, sinyal_info: { ringkas: String(o.ringkas ?? "").slice(0, 300), sumber, tanggal: hariIni() } }, updatedAt: new Date() }).where(eq(s.profiles.id, p.id));
    }
    return { hasil: { sinyal }, sumber };
  });
}

export async function batasRiset() {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "riset_per_hari"));
  const batas = Number(r?.nilai ?? 10);
  const [n] = await db.select({ n: sql<number>`count(*)::int` }).from(s.researchJobs).where(gte(s.researchJobs.createdAt, sql`date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta'`));
  return { batas, terpakai: n?.n ?? 0, sisa: Math.max(0, batas - (n?.n ?? 0)) };
}

/** Riset harian dalam batas: prospek untuk klien, lalu lengkapi profil, lalu sinyal beli. */
export async function risetHarian() {
  if (!risetAktif()) return { jalan: 0, alasan: "Kunci pencarian atau AI belum dipasang" };
  let { sisa } = await batasRiset();
  let jalan = 0;
  const hidup = isNull(s.profiles.dihapusAt);
  const klien = await db.select().from(s.profiles).where(and(hidup, eq(s.profiles.klien, true)));
  for (const k of klien) { if (sisa-- <= 0) break; await cariProspek(k); jalan++; }
  if (sisa > 0) {
    const kandidat = (await db.select().from(s.profiles).where(hidup).orderBy(desc(s.profiles.kenalCoach)).limit(200))
      .filter((p) => !(p.data as Record<string, unknown>).riset && kolomKosong(p).length >= KOLOM_INTI.length / 2);
    for (const p of kandidat) { if (sisa-- <= 0) break; await lengkapiProfil(p); jalan++; }
  }
  if (sisa > 0) {
    const pembeli = await db.select().from(s.profiles).where(and(hidup, eq(s.profiles.kenalCoach, false))).orderBy(asc(s.profiles.updatedAt)).limit(50);
    for (const p of pembeli) { if (sisa-- <= 0) break; await pantauSinyal(p); jalan++; }
  }
  return { jalan };
}
