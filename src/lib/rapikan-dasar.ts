/**
 * Rapikan data Network: menemukan profil ganda dan jawaban "rutin dibeli" yang kemungkinan maksudnya mitra.
 * Fungsi murni supaya bisa diuji. Tidak ada yang diubah otomatis, Coach yang memutuskan.
 */
import { layananUtama, sudahDicek } from "./cocok";
import { PEREKOMENDASI, SITUASI_BERSAMA, layananDari } from "./konsep-bisnis";
import { rapikanWa } from "./kartu-dasar";

type Orang = { id: string; nama: string; bisnis: string; wa: string | null; email: string | null };
export type Ganda<T> = { a: T; b: T; sebab: string };

const GELAR = new Set(["bapak", "ibu", "pak", "bu", "bpk", "dr", "ir", "se", "st", "sh", "mm", "mba", "skom", "spd", "msi", "cfp"]);
const kataNama = (n: string) => n.toLowerCase().replace(/\(.*?\)/g, " ").replace(/\./g, "").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((x) => x && !GELAR.has(x));
export const kunciPasangan = (a: string, b: string) => [a, b].sort().join("|");

function sebabGanda(a: Orang, b: Orang) {
  const x = kataNama(a.nama), y = kataNama(b.nama);
  const [pendek, panjang] = x.length <= y.length ? [x, y] : [y, x];
  const namaSama = pendek.length > 0 && pendek.length === panjang.length && [...x].sort().join(" ") === [...y].sort().join(" ");
  const namaMirip = pendek.length >= 2 && pendek.every((k) => panjang.includes(k));
  const wa = rapikanWa(a.wa ?? ""), waSama = Boolean(wa) && wa === rapikanWa(b.wa ?? "");
  const emailSama = Boolean(a.email) && a.email!.trim().toLowerCase() === b.email?.trim().toLowerCase();
  const kontak = waSama ? "nomor WhatsApp sama" : emailSama ? "email sama" : "";
  if (namaSama || namaMirip) return [namaSama ? "Nama sama" : "Nama mirip", kontak].filter(Boolean).join(", ");
  // Nomor sama dengan nama lain bisa jadi rekan sekantor, jadi tetap ditunjukkan dengan sebabnya.
  return kontak ? kontak[0].toUpperCase() + kontak.slice(1) + ", nama berbeda" : "";
}

/** Pasangan profil yang mungkin orang yang sama. `bukan` = pasangan yang sudah dinyatakan berbeda oleh Coach. */
export function cariGanda<T extends Orang>(profil: T[], bukan: string[] = []): Ganda<T>[] {
  const lewat = new Set(bukan), hasil: Ganda<T>[] = [];
  for (let i = 0; i < profil.length; i++)
    for (let k = i + 1; k < profil.length; k++) {
      const sebab = sebabGanda(profil[i], profil[k]);
      if (sebab && !lewat.has(kunciPasangan(profil[i].id, profil[k].id))) hasil.push({ a: profil[i], b: profil[k], sebab });
    }
  // Nama yang sama lebih mungkin ganda daripada nomor yang sama dengan nama lain.
  return hasil.sort((x, y) => Number(y.sebab.startsWith("Nama")) - Number(x.sebab.startsWith("Nama")));
}

/** Orang yang mengirim form dua kali: nomor WhatsApp DAN nama sama. */
export const orangSama = (a: Pick<Orang, "nama" | "wa">, b: Pick<Orang, "nama" | "wa">) =>
  /^Nama.*WhatsApp sama$/.test(sebabGanda({ id: "", bisnis: "", email: null, ...a }, { id: "", bisnis: "", email: null, ...b }));

const daftar = (v: unknown) => (Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split(",") : []).map((x) => x.trim()).filter(Boolean);
const temu = (a: Set<string>, b: Set<string>) => [...a].some((x) => b.has(x));

/** Jawaban yang sama juga ditulis di Mitra Searah. */
export function jugaMitra(item: string, mitra: string[]) {
  const x = layananDari(item);
  return mitra.some((m) => m.toLowerCase() === item.toLowerCase() || temu(x, layananDari(m)));
}

/** Dibeli sesekali per proyek. Rutin hanya masuk akal untuk perusahaan dengan tim besar. */
const JARANG_RUTIN = new Set(["rekrutmen", "training", "coaching", "kontraktor", "furnitur", "desain_interior", "eo"]);
type Isian = Parameters<typeof layananUtama>[0] & { mitraSearah?: string | null; data?: Record<string, unknown> | null };
const timBesar = (p: Isian) => ["21 sampai 100", "Lebih dari 100"].includes(String(p.data?.tim ?? ""));

export type ButuhRagu = { item: string; sebab: string; /** Tandanya jelas, jadi pilihan ini sudah terpilih di awal. */ saran?: PilihanButuh };

/** Isian "rutin dibeli" yang mungkin maksudnya mitra. Kosong kalau sudah dicek Coach atau diisi lewat pertanyaan versi baru. */
export function butuhRagu(p: Isian): ButuhRagu[] {
  if (sudahDicek(p)) return [];
  const mitra = daftar(p.mitraSearah), utama = layananUtama(p);
  return daftar(p.data?.butuh).flatMap((item): ButuhRagu[] => {
    const x = layananDari(item);
    // Memilih profesinya sendiri: dia penjualnya, bukan pembeli dan bukan mitra.
    if (temu(x, utama)) return [{ item, saran: "hapus", sebab: "bidangnya sendiri, kemungkinan salah pilih" }];
    if (jugaMitra(item, mitra)) return [{ item, saran: "mitra", sebab: "juga ditulis sebagai Mitra Searah" }];
    if ([...x].some((k) => [...utama].some((u) => PEREKOMENDASI[k]?.includes(u) || PEREKOMENDASI[u]?.includes(k)))) return [{ item, sebab: "bidangnya biasa saling merujuk" }];
    const s = SITUASI_BERSAMA.find((z) => z.layanan.some((k) => x.has(k)) && z.layanan.some((k) => utama.has(k)));
    if (s) return [{ item, sebab: `biasa melayani klien yang sama saat ${s.nama}` }];
    return !timBesar(p) && [...x].some((k) => JARANG_RUTIN.has(k)) ? [{ item, sebab: "jarang dibeli rutin, kecuali oleh perusahaan bertim besar" }] : [];
  });
}

export type PilihanButuh = "mitra" | "beli" | "keduanya" | "hapus";
/** Terapkan keputusan Coach. Isian yang tidak disebut tidak berubah. */
export function terapkanButuh(p: { mitraSearah: string | null; data: Record<string, unknown> }, pilihan: Record<string, PilihanButuh>) {
  const butuh = daftar(p.data.butuh), mitra = daftar(p.mitraSearah);
  for (const item of butuh) if (["mitra", "keduanya"].includes(pilihan[item]) && !mitra.some((m) => m.toLowerCase() === item.toLowerCase())) mitra.push(item);
  return { mitraSearah: mitra.join(", ") || null, butuh: butuh.filter((x) => pilihan[x] !== "mitra" && pilihan[x] !== "hapus") };
}
