/** Kartu nama digital Coach (/hi). Fungsi murni: bentuk isi, pemeriksaan isian tamu, dan penggabungan aman. */
import { z } from "zod";

/** Teks dua bahasa. Inggris kosong berarti memakai teks Indonesia. */
export type Dwi = { id: string; en: string };
const dwi = (maks: number) => z.object({ id: z.string().max(maks), en: z.string().max(maks * 2) });

/** Foto bawaan di /kartu/img atau unggahan Coach. */
const foto = z.string().regex(/^\/(kartu\/img|api\/publik\/kartu\/foto)\/[A-Za-z0-9._-]+$/);
/** "biogains" dan "profil" membuka halaman di kartu ini, selain itu alamat web. */
const alamat = z.string().max(500).transform(rapikanAlamat);
const kartu = z.object({ f: foto, t: dwi(80), s: dwi(120), u: alamat, on: z.boolean(), utuh: z.boolean().optional() });
const layar = z.object({ sapa: dwi(60), sub: dwi(160), kartu: z.array(kartu).max(12) });

export const UKURAN = ["bread", "cheese", "meat"] as const;
const dasar = { judul: dwi(120), ukuran: z.enum(UKURAN).optional() };
const baris = z.array(z.object({ a: dwi(120), b: dwi(1200) })).max(30);
const blok = z.discriminatedUnion("j", [
  z.object({ j: z.literal("baris"), ...dasar, isi: baris }),
  z.object({ j: z.literal("nomor"), ...dasar, isi: baris }),
  z.object({ j: z.literal("huruf"), ...dasar, isi: baris }),
  z.object({ j: z.literal("daftar"), ...dasar, gaya: z.enum(["lencana", "poin", "pas", "tidak"]), teks: dwi(3000) }),
  z.object({ j: z.literal("pesan"), ...dasar, teks: dwi(4000) }),
  z.object({ j: z.literal("foto"), ...dasar, foto: z.array(foto).max(12) }),
  z.object({ j: z.literal("video"), ...dasar, u: alamat, f: foto }),
]);
export const KUNCI_BAGIAN = ["bni", "gains", "bisnis", "sphere", "klien", "rujuk"] as const;
// atas: foto di bagian atas halaman Biogains. Kosong berarti foto bawaan.
const bagian = z.object({ k: z.enum(KUNCI_BAGIAN), judul: dwi(80), atas: foto.optional(), blok: z.array(blok).max(20) });

export const skemaIsi = z.object({
  peran: dwi(80), bni: layar, non: layar, web: z.array(kartu).max(4),
  bio: z.array(bagian).length(KUNCI_BAGIAN.length).refine((b) => b.every((x, i) => x.k === KUNCI_BAGIAN[i])),
});
export type IsiKartu = z.infer<typeof skemaIsi>;
export type KartuLink = z.infer<typeof kartu>;
export type Blok = z.infer<typeof blok>;

/** Alamat selalu http(s). Skema lain (javascript:, data:) dibuang supaya link tamu aman. */
export function rapikanAlamat(u: string): string {
  const t = u.trim();
  if (!t || t === "biogains" || t === "profil") return t;
  const bersih = /^https?:\/\//i.test(t) ? t : "https://" + t.replace(/^[a-z][a-z0-9+.-]*:(?!\d)/i, "").replace(/^\/+/, "");
  try { return new URL(bersih).href.replace(/^(https?:\/\/[^/]+)\/$/, "$1"); } catch { return ""; }
}

/** Semua teks dua bahasa di dalam isi, berurutan dengan alamatnya. */
export function semuaTeks(x: unknown, jalur = ""): { jalur: string; teks: Dwi }[] {
  if (Array.isArray(x)) return x.flatMap((v, i) => semuaTeks(v, `${jalur}.${i}`));
  if (!x || typeof x !== "object") return [];
  const o = x as Record<string, unknown>;
  if (typeof o.id === "string" && typeof o.en === "string") return [{ jalur, teks: o as unknown as Dwi }];
  return Object.entries(o).flatMap(([k, v]) => semuaTeks(v, `${jalur}.${k}`));
}

/**
 * Teks yang perlu diterjemahkan: Indonesianya berubah atau baru, dan Inggrisnya tidak ikut diubah Coach.
 * Dibandingkan lewat pasangan teks, bukan posisi, supaya memindah urutan tidak memicu terjemahan.
 */
export function perluTerjemah(lama: IsiKartu, baru: IsiKartu): Dwi[] {
  const pasangan = new Set(semuaTeks(lama).map(({ teks }) => `${teks.id}\u0000${teks.en}`));
  const enLama = new Set(semuaTeks(lama).map(({ teks }) => teks.en));
  return semuaTeks(baru).map((x) => x.teks).filter((t) => t.id.trim() && !pasangan.has(`${t.id}\u0000${t.en}`) && (!t.en.trim() || enLama.has(t.en)));
}

/** "0811 2060 043", "+62 811...", "811..." menjadi "62811...". Kosong kalau bukan nomor yang masuk akal. */
export function rapikanWa(v: string): string {
  const t = v.trim();
  let d = t.replace(/\D/g, "");
  if (!t.startsWith("+")) d = d.startsWith("00") ? d.slice(2) : d.startsWith("0") ? "62" + d.slice(1) : d.startsWith("8") ? "62" + d : d;
  d = d.replace(/^620+/, "62");
  return /^[1-9]\d{8,14}$/.test(d) ? d : "";
}

export const ASAL = ["bni", "pemilik", "perusahaan", "lain"] as const;
export type Asal = (typeof ASAL)[number];
export const LABEL_ASAL: Record<Asal, string> = { bni: "BNI", pemilik: "Pemilik bisnis", perusahaan: "Perusahaan", lain: "Lainnya" };
export type Isian = { nama: string; wa: string; bisnis: string; asal: Asal; chapter: string };

const bersih = (v: unknown, maks: number) => (typeof v === "string" ? v : "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, maks);

/** Periksa isian tamu. `salah` berisi nama kolom yang perlu diperbaiki. */
export function periksaIsian(x: unknown): { ok: true; isian: Isian } | { ok: false; salah: string[] } {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const asal = ASAL.find((a) => a === o.asal);
  const i = { nama: bersih(o.nama, 100), wa: rapikanWa(bersih(o.wa, 40)), bisnis: bersih(o.bisnis, 140), chapter: asal === "bni" ? bersih(o.chapter, 60) : "" };
  const salah = [
    ...(i.nama.length < 2 ? ["nama"] : []), ...(i.wa ? [] : ["wa"]),
    ...(i.bisnis || asal === "lain" ? [] : ["bisnis"]), ...(asal ? [] : ["asal"]), ...(asal === "bni" && !i.chapter ? ["chapter"] : []),
  ];
  return salah.length || !asal ? { ok: false, salah } : { ok: true, isian: { ...i, asal } };
}

const kosong = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);
const tampil = (v: unknown) => (Array.isArray(v) ? v.map(String).join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v));

/**
 * Gabungkan jawaban dari orang yang nomornya sudah tercatat. Siapa pun bisa mengetik nomor orang lain,
 * jadi hanya bagian kosong yang diisi. Yang berbeda dikembalikan untuk dicek Coach.
 */
export function isiYangKosong(lama: Record<string, unknown>, baru: Record<string, unknown>) {
  const isi: Record<string, unknown> = {}, beda: string[] = [];
  for (const [k, v] of Object.entries(baru)) {
    if (kosong(v)) continue;
    if (kosong(lama[k])) isi[k] = v;
    else if (tampil(lama[k]).toLowerCase() !== tampil(v).toLowerCase()) beda.push(`${k}: ${tampil(v)}`);
  }
  return { isi, beda };
}
