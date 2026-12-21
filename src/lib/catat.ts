import type { Pertanyaan } from "./form";
/**
 * Catat 121: kolom yang diisi dari rekaman, dan perapian hasil ekstraksi AI.
 * Fungsi murni, dipakai server (simpan) dan browser (form cek hasil).
 */

/** Kolom profil yang bisa diisi dari obrolan 121. */
export const KOLOM_PROFIL_CATAT = [
  ["industri", "Industri"],
  ["subIndustri", "Sub-bidang"],
  ["produk", "Produk atau jasa"],
  ["pembeliIdeal", "Pembeli ideal"],
  ["b2", "B2B atau B2C"],
  ["wilayah", "Wilayah layanan"],
  ["nilaiTransaksi", "Nilai transaksi"],
  ["sedangMencari", "Sedang mencari"],
  ["urgensi", "Urgensi"],
  ["mitraSearah", "Mitra Searah"],
] as const;

/** Kolom sesi, sama dengan 121 Notebook. */
export const KOLOM_SESI = [
  ["bread", "Bread", "Produk entry level dan harga"],
  ["cheese", "Cheese", "Produk utama dan harga"],
  ["meat", "Meat", "Produk premium atau proyek besar dan harga"],
  ["trigger", "Trigger words", "Kalimat yang menandakan orang butuh produknya"],
  ["sphere", "Contact sphere", "Bidang yang melayani klien yang sama"],
  ["klien", "Contoh klien", "Klien yang pernah dilayani"],
  ["good", "Good referrals", "Referral yang dia cari"],
  ["bad", "Bad referrals", "Referral yang tidak dia mau"],
  ["notes", "Catatan", "Hal lain yang penting"],
] as const;

export const COCOK = ["ya", "mungkin", "tidak"] as const;

const q121 = (urutan: number, kunci: string, tipe: Pertanyaan["tipe"], teks: string, opsi: string[] = [], syarat: Pertanyaan["syarat"] = {}): Pertanyaan =>
  ({ kunci: `c_${kunci}`, teks, tipe, opsi, syarat, kolomProfil: null, urutan });

export type Komisi = { ada: "Ada" | "Tidak ada" | "Belum dibahas"; jenis?: "persen" | "rupiah"; nilai?: number };

/** "10%", "7,5 %", "Rp 5 jt", "5.000.000", "2 juta" menjadi jenis dan angka. */
export function bacaBesaranFee(t: string): { jenis: "persen" | "rupiah"; nilai: number } | null {
  const s = t.toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return null;
  if (s.includes("%")) { const n = Number(s.replace(/[^0-9,.]/g, "").replace(",", ".")); return n > 0 ? { jenis: "persen", nilai: Math.min(100, n) } : null; }
  const juta = /jt|juta/.test(s);
  const angka = juta ? Number(s.replace(/[^0-9,.]/g, "").replace(",", ".")) * 1e6 : Number(s.replace(/[^0-9]/g, ""));
  if (!(angka > 0)) return null;
  return angka <= 100 && !juta ? { jenis: "persen", nilai: angka } : { jenis: "rupiah", nilai: Math.round(angka) };
}

/** Fee dari komisi seorang penjual, untuk simpul baru. */
export function feeDariKomisi(k: unknown): { feePersen: string | null; feeRupiah: number | null } | null {
  const x = (k && typeof k === "object" ? k : {}) as Komisi;
  if (x.ada === "Tidak ada") return { feePersen: "0", feeRupiah: null };
  if (x.ada !== "Ada" || !x.nilai || x.nilai <= 0) return null;
  return x.jenis === "rupiah" ? { feePersen: null, feeRupiah: Math.round(x.nilai) } : { feePersen: String(Math.min(100, x.nilai)), feeRupiah: null };
}

/** Nilai fee satu simpul: rupiah tetap kalau ada, kalau tidak persen dari nilai deal (bawaan 10%). */
export const nilaiFee = (m: { nilai: number | null; feePersen: string | null; feeRupiah?: number | null }) =>
  m.feeRupiah ?? ((m.nilai ?? 0) * Number(m.feePersen ?? 10)) / 100;

export const DALAM_OPSI = ["Kenal", "Paham bisnisnya", "Sudah saling referral"];
export const NEXT_OPSI = ["Jadwalkan 121 lagi", "Kenalkan ke seseorang", "Follow up lewat WA", "Kirim link isi sendiri", "Tawarkan jadi klien", "Belum ada"];

/** Pertanyaan khusus Coach saat Catat 121 versi pilihan. Muncul setelah pertanyaan profil yang masih kosong. */
export const TANYA_121: Pertanyaan[] = [
  q121(300, "dalam", "pilihan", "Hubungan Coach dengan dia sekarang?", DALAM_OPSI, { tanpaLain: true }),
  q121(320, "ref", "multi", "Referral antara Coach dan dia", ["Dia pernah kasih saya referral", "Saya pernah kasih dia referral"], { tanpaLain: true }),
  q121(330, "cocok", "swipe", "Cocok jadi klien Coach?", ["Tidak", "Ya", "Mungkin"], { kiri: "Tidak", kanan: "Ya", tengah: "Mungkin" }),
  q121(335, "fee", "fee", "Commission fee"),
  q121(340, "next", "pilihan", "Next step", NEXT_OPSI),
  q121(350, "catatan", "catatan", "Catatan tambahan (boleh kosong)", [], { petunjuk: "Produk dan harga (bread, cheese, meat), trigger words, contoh klien, siapa yang dia kenal. Catatan panjang dirapikan AI ke kolomnya." }),
];

export type HasilCatat = {
  profil: Record<string, string>;
  sesi: Record<string, string>;
  siapaDikenal: string;
  cocokJadiKlien: "" | (typeof COCOK)[number];
  nextStep: string;
  /** Kolom (profil atau sesi) yang AI ragukan. */
  ragu: string[];
};

export const KOSONG: HasilCatat = { profil: {}, sesi: {}, siapaDikenal: "", cocokJadiKlien: "", nextStep: "", ragu: [] };

const teks = (v: unknown, maks = 600) => (typeof v === "string" || typeof v === "number" ? String(v) : Array.isArray(v) ? v.join(", ") : "").replace(/\s+/g, " ").trim().slice(0, maks);
const KUNCI_PROFIL: readonly string[] = KOLOM_PROFIL_CATAT.map(([k]) => k);
const KUNCI_SESI: readonly string[] = KOLOM_SESI.map(([k]) => k);

/** Rapikan JSON dari model: hanya kunci yang dikenal, teks pendek, nilai kosong dibuang. */
export function rapikanCatat(x: unknown): HasilCatat {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const ambil = (src: unknown, kunci: readonly string[]) => {
    const s = (src && typeof src === "object" ? src : {}) as Record<string, unknown>;
    return Object.fromEntries(kunci.map((k) => [k, teks(s[k])]).filter(([, v]) => v));
  };
  const profil = ambil(o.profil, KUNCI_PROFIL);
  const sesi = ambil(o.sesi, KUNCI_SESI);
  const c = teks(o.cocok_jadi_klien ?? o.cocokJadiKlien).toLowerCase();
  const ragu = (Array.isArray(o.ragu) ? o.ragu : []).map(String).filter((k) => (k in profil) || (k in sesi));
  return {
    profil,
    sesi,
    siapaDikenal: teks(o.siapa_dikenal ?? o.siapaDikenal, 1000),
    cocokJadiKlien: (COCOK as readonly string[]).includes(c) ? (c as HasilCatat["cocokJadiKlien"]) : "",
    nextStep: teks(o.next_step ?? o.nextStep, 300),
    ragu: [...new Set(ragu)],
  };
}

export function promptEkstrak(nama: string, bisnis: string) {
  return `Kamu mencatat hasil 121 (pertemuan satu lawan satu) Coach Dedy Dahlan dengan ${nama} dari ${bisnis}.
Dari transkrip atau isi dokumen (catatan, profil, proposal, daftar kebutuhan), isi JSON berikut. Hanya isi yang benar-benar disebut. Kalau tidak disebut, kosongkan (string kosong). Jangan mengarang.
Tulis singkat dalam Bahasa Indonesia, tanpa em dash. Jangan masukkan data sensitif (agama, kesehatan, omzet pribadi).
{
  "profil": { ${KOLOM_PROFIL_CATAT.map(([k, l]) => `"${k}": "${l}"`).join(", ")} },
  "sesi": { ${KOLOM_SESI.map(([k, , d]) => `"${k}": "${d}"`).join(", ")} },
  "siapa_dikenal": "Orang atau perusahaan yang dia kenal dan relevan untuk perkenalan",
  "cocok_jadi_klien": "ya | mungkin | tidak | kosong, kesan apakah dia cocok jadi klien Coach",
  "next_step": "Langkah berikutnya yang disepakati",
  "ragu": ["kunci kolom yang isinya kamu ragukan atau hanya tersirat"]
}
Permintaan atau kebutuhan yang dia sampaikan (dicari, diminta, ingin dikenalkan) masuk ke "sedangMencari"; tindak lanjut yang diminta ke Coach masuk ke "next_step".
Catatan: b2 diisi "B2B", "B2C", atau "Keduanya". urgensi diisi "Sekarang", "3 bulan lagi", atau "Sekadar terbuka".`;
}
