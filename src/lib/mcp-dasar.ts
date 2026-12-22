/**
 * Koneksi Claude ke Network: kolom yang boleh diisi, pemeriksaan isian, dan penggabungan aman.
 * Fungsi murni. Izin berbagi data, status klien, fee, dan penghapusan sengaja tidak tersedia dari sini.
 */
import { cariChapter, namaChapter, type DaftarBni } from "./bni";
import { KUNCI_DATA, KOLOM_SESI } from "./catat";
import { FORM_DASAR } from "./form";
import { rapikanWa } from "./kartu-dasar";
import { MAKS_ISI } from "./sesi-dasar";

export type Kolom = { kunci: string; label: string; tempat: "kolom" | "data"; banyak: boolean; opsi: string[]; bebas: boolean; maks: number };

const LABEL: Record<string, string> = {
  nama: "Nama", bisnis: "Nama bisnis", wa: "WhatsApp", email: "Email", kota: "Kota", industri: "Industri", subIndustri: "Sub-bidang", b2: "B2B atau B2C",
  produk: "Produk", pembeliIdeal: "Pembeli ideal", wilayah: "Wilayah layanan", nilaiTransaksi: "Nilai transaksi", sedangMencari: "Sedang mencari", urgensi: "Urgensi", mitraSearah: "Mitra Searah",
};
const kol = (kunci: string, maks: number): Kolom => ({ kunci, label: LABEL[kunci], tempat: "kolom", banyak: false, opsi: [], bebas: true, maks });

/** Kolom profil diambil dari bank pertanyaan, supaya isian lewat Claude sama bentuknya dengan isian form. */
export const KOLOM: Kolom[] = [
  kol("nama", 120), kol("bisnis", 160), kol("wa", 40), kol("email", 160),
  ...FORM_DASAR.filter((q) => q.tipe !== "kontak" && q.tipe !== "izin" && !q.syarat.klien).map((q): Kolom => q.kolomProfil
    ? { ...kol(q.kolomProfil, 600), opsi: q.kunci === "sub" ? [] : q.opsi, bebas: q.tipe !== "swipe" && !q.syarat.tanpaLain }
    : { kunci: q.kunci, label: q.teks, tempat: "data", banyak: q.tipe === "multi", opsi: q.opsi, bebas: !q.syarat.tanpaLain, maks: 500 }),
  ...KOLOM_SESI.filter(([k]) => KUNCI_DATA[k]).map(([k, l, t]): Kolom => ({ kunci: KUNCI_DATA[k], label: `${l}: ${t}`, tempat: "data", banyak: false, opsi: [], bebas: true, maks: 1000 })),
  { kunci: "chapter", label: "Chapter BNI, tanpa awalan BNI", tempat: "data", banyak: false, opsi: [], bebas: true, maks: 60 },
  { kunci: "region", label: "Region BNI", tempat: "data", banyak: false, opsi: [], bebas: true, maks: 60 },
];
const PETA = new Map(KOLOM.map((k) => [k.kunci, k]));

export type Nilai = string | string[];
const bersih = (v: unknown, maks: number) => (typeof v === "string" || typeof v === "number" ? String(v) : "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maks);

/** Periksa isian dari Claude. Kunci tidak dikenal dan nilai kosong ditolak, bukan diabaikan diam-diam. */
export function rapikanIsi(x: unknown): { isi: Record<string, Nilai>; galat: string[] } {
  const isi: Record<string, Nilai> = {}, galat: string[] = [];
  if (!x || typeof x !== "object" || Array.isArray(x)) return { isi, galat: ["isi harus berupa objek kolom dan nilai"] };
  for (const [k, v] of Object.entries(x)) {
    const c = PETA.get(k);
    if (!c) { galat.push(`Kolom "${k}" tidak dikenal atau tidak boleh diubah dari sini`); continue; }
    const daftar = [...new Set((Array.isArray(v) ? v : [v]).map((t) => bersih(t, c.banyak || Array.isArray(v) ? 80 : c.maks)).filter(Boolean))].slice(0, 30);
    if (!daftar.length) { galat.push(`${k}: nilai kosong. Mengosongkan kolom hanya bisa dari Simpul`); continue; }
    if (!c.bebas) {
      const cocok = daftar.map((t) => c.opsi.find((o) => o.toLowerCase() === t.toLowerCase()));
      if (cocok.some((o) => !o) || (!c.banyak && cocok.length > 1)) { galat.push(`${k}: pilih salah satu dari ${c.opsi.join(" | ")}`); continue; }
      isi[k] = c.banyak ? (cocok as string[]) : cocok[0]!;
      continue;
    }
    let teks = daftar.join(", ").slice(0, c.maks);
    if (k === "wa" && !(teks = rapikanWa(teks))) { galat.push("wa: nomor WhatsApp belum benar"); continue; }
    if (k === "email" && !/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(teks)) { galat.push("email: format belum benar"); continue; }
    isi[k] = c.banyak ? daftar : teks;
  }
  return { isi, galat };
}

/** Ejaan chapter resmi, dan region mengikuti daftar chapter. */
export function rapikanChapter(isi: Record<string, Nilai>, d: DaftarBni): Record<string, Nilai> {
  if (typeof isi.chapter !== "string") return isi;
  const kenal = cariChapter(d, isi.chapter);
  return { ...isi, chapter: kenal?.[0] ?? namaChapter(isi.chapter), ...(kenal?.[1] ? { region: kenal[1] } : {}) };
}

const tampil = (v: unknown) => (Array.isArray(v) ? v.map(String).join(", ") : String(v ?? "")).trim();
const kosong = (k: string, v: unknown) => !tampil(v) || (k === "bisnis" && tampil(v) === "-");
const banding = (k: string, v: unknown) => (k === "wa" ? rapikanWa(tampil(v)) || tampil(v) : tampil(v).toLowerCase());

export type Beda = { kolom: string; sekarang: string; usulan: string };

/**
 * Isi lama tidak pernah tertimpa kecuali kolomnya disebut di `timpa`.
 * Nilai lama yang diganti dikembalikan supaya tercatat di riwayat.
 */
export function gabungIsi(lama: { kolom: Record<string, unknown>; data: Record<string, unknown> }, baru: Record<string, Nilai>, timpa: string[] = []) {
  const kolom: Record<string, string> = {}, data: Record<string, unknown> = {}, beda: Beda[] = [], diganti: Beda[] = [], terisi: string[] = [];
  for (const [k, v] of Object.entries(baru)) {
    const c = PETA.get(k)!;
    const l = c.tempat === "kolom" ? lama.kolom[k] : lama.data[k];
    const b = { kolom: k, sekarang: tampil(l), usulan: tampil(v) };
    if (!kosong(k, l)) {
      if (banding(k, l) === banding(k, v)) continue;
      if (!timpa.includes(k)) { beda.push(b); continue; }
      diganti.push(b);
    } else terisi.push(k);
    if (c.tempat === "kolom") kolom[k] = tampil(v); else data[k] = v;
  }
  if (data.chapter) data.bni = true;
  return { kolom, data, beda, diganti, terisi };
}

export const labelKolom = (k: string) => LABEL[k] ?? PETA.get(k)?.label.split(":")[0] ?? k;

/** Satu-satunya alamat balik yang diterima: server Claude. Kode izin tidak bisa dikirim ke tempat lain. */
export const BALIK = "https://claude.ai/api/mcp/auth_callback";
export const KLIEN = "claude";
export const LINGKUP = "network";

export type Minta = { state: string; challenge: string };

/** Periksa permintaan izin. Dipakai halaman persetujuan dan sekali lagi saat Coach menekan Izinkan. */
export function periksaMinta(q: Record<string, unknown>, sumber: string): { ok: true; minta: Minta } | { ok: false; galat: string } {
  const t = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : "");
  if (t("client_id") !== KLIEN || t("redirect_uri") !== BALIK) return { ok: false, galat: "Permintaan ini bukan dari Claude." };
  if (t("response_type") !== "code" || t("code_challenge_method") !== "S256" || !/^[A-Za-z0-9_-]{43}$/.test(t("code_challenge"))) return { ok: false, galat: "Permintaan tidak lengkap. Ulangi dari Claude." };
  if (t("resource") && t("resource").replace(/\/$/, "") !== sumber) return { ok: false, galat: "Alamat koneksi tidak cocok dengan Simpul ini." };
  if (t("state").length > 3000) return { ok: false, galat: "Permintaan tidak lengkap. Ulangi dari Claude." };
  return { ok: true, minta: { state: t("state"), challenge: t("code_challenge") } };
}

export type IsianSesi = { tanggal: string; luar: boolean; dibahas: string; nextStep: string | null; janji: string[] };
const tanggalSah = (t: string) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(t)) && new Date(t).toISOString().startsWith(t);

/** Periksa catatan pertemuan dari Claude. Yang terlalu panjang ditolak, bukan dipotong, supaya tidak ada isi yang hilang. */
export function rapikanSesi(x: Record<string, unknown>, hariIni: string): { sesi: IsianSesi; galat: string[] } {
  const galat: string[] = [];
  const t = (k: string) => (typeof x[k] === "string" ? (x[k] as string) : "").replace(/\r/g, "").trim();
  const tanggal = t("tanggal") || hariIni;
  if (!tanggalSah(tanggal)) galat.push("tanggal: pakai bentuk yyyy-mm-dd");
  else if (tanggal > hariIni) galat.push("tanggal: pertemuan belum terjadi");
  if (x.jenis !== "121" && x.jenis !== "luar") galat.push("jenis: pilih 121 atau luar");
  const dibahas = t("dibahas"), next = t("langkah_berikutnya").replace(/\s+/g, " ");
  if (!dibahas) galat.push("dibahas: wajib diisi");
  if (dibahas.length > MAKS_ISI) galat.push(`dibahas: maksimal ${MAKS_ISI} huruf`);
  if (next.length > 300) galat.push("langkah_berikutnya: maksimal 300 huruf");
  const janji = Array.isArray(x.janji) ? x.janji.map((j) => (typeof j === "string" ? j.replace(/\s+/g, " ").trim() : "")).filter(Boolean) : [];
  if (janji.length > 6 || janji.some((j) => j.length > 200)) galat.push("janji: maksimal 6, masing-masing 200 huruf");
  return { sesi: { tanggal, luar: x.jenis === "luar", dibahas, nextStep: next || null, janji: [...new Set(janji)] }, galat };
}
