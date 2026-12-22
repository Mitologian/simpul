/**
 * Pool pembeli korporat: HRD, procurement, klien Coach. Hanya sisi pembeli.
 * Fungsi murni, tanpa database. Form lebih pendek dari form Network.
 */
import { BIDANG, type Jawaban, type Pertanyaan, type Syarat, type Tipe } from "./form";

const p = (urutan: number, kunci: string, tipe: Tipe, teks: string, kolomProfil: string | null, opsi: string[] = [], syarat: Syarat = {}): Pertanyaan =>
  ({ kunci, teks, tipe, opsi, syarat, kolomProfil, urutan });

/** Kebutuhan pembelian korporat dan bidang penyedia di Network yang melayaninya. */
export const KEBUTUHAN: Record<string, { industri: string; sub?: string[] }> = {
  "Training dan pengembangan SDM": { industri: "SDM & pengembangan", sub: ["Training", "Coaching", "Konsultan SDM"] },
  "Rekrutmen": { industri: "SDM & pengembangan", sub: ["Rekrutmen"] },
  "Software dan sistem": { industri: "Teknologi" },
  "Pemasaran dan agensi": { industri: "Pemasaran & kreatif" },
  "Event dan gathering": { industri: "Pemasaran & kreatif", sub: ["Event organizer"] },
  "Interior dan renovasi kantor": { industri: "Interior & properti" },
  "Akuntan, pajak, dan legal": { industri: "Keuangan & legal" },
  "Logistik dan pengiriman": { industri: "Logistik" },
  "Katering dan F&B": { industri: "F&B" },
  "Cetak, kemasan, dan supplier": { industri: "Manufaktur & distribusi" },
};

/** Huruf pertama kecil untuk dipakai di tengah kalimat, singkatan seperti SDM tetap. */
const kecil = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

const OPSI_KEBUTUHAN = Object.keys(KEBUTUHAN);

export const FORM_PEMBELI: Pertanyaan[] = [
  p(10, "kontak", "kontak", "Kenalan dulu", null),
  p(12, "jabatan", "pilihan", "Peran Anda di perusahaan?", "jabatan", ["HRD atau L&D", "Procurement", "Pemilik atau direksi", "Manajer operasional", "Marketing", "Finance"]),
  p(20, "industri", "pilihan", "Bidang perusahaan Anda?", "industri", [...Object.keys(BIDANG), "Pemerintah atau BUMN"]),
  p(25, "ukuran", "pilihan", "Berapa karyawan di perusahaan Anda?", null, ["Di bawah 50", "50 sampai 200", "200 sampai 1.000", "Di atas 1.000"], { tanpaLain: true }),
  p(30, "sedang", "multi", "Sedang dicari sekarang?", null, OPSI_KEBUTUHAN),
  p(31, "sedang_detail", "teks", "Spesifiknya apa?", null, [], { petunjuk: "Mis. training leadership untuk 40 manajer" }),
  p(40, "rutin", "multi", "Yang rutin dibeli perusahaan?", null, OPSI_KEBUTUHAN),
  p(50, "akan", "multi", "Yang akan dicari 6 bulan ke depan?", null, OPSI_KEBUTUHAN),
  p(55, "urgensi", "swipe", "Seberapa mendesak yang sedang dicari?", null, ["Sekadar terbuka", "Sekarang", "3 bulan lagi"], { kiri: "Sekadar terbuka", kanan: "Sekarang", tengah: "3 bulan lagi" }),
  p(60, "anggaran", "pilihan", "Kisaran anggaran satu pembelian?", null, ["Di bawah Rp 10 jt", "Rp 10 jt sampai 50 jt", "Rp 50 jt sampai 250 jt", "Rp 250 jt sampai 1 M", "Di atas Rp 1 M"], { tanpaLain: true }),
  p(70, "pemutus", "pilihan", "Siapa yang memutuskan pembelian?", null, ["Saya sendiri", "Atasan langsung", "Tim atau komite", "Direksi"], { tanpaLain: true }),
  p(200, "izin", "izin", "Izin data", null, ["Kebutuhan saya boleh disampaikan ke penyedia yang cocok", "Nama dan WhatsApp saya boleh dihubungi penyedia"]),
];

export const KOLOM_PEMBELI = ["nama", "wa", "email", "bisnis"] as const;
export const LABEL_PEMBELI: Record<string, string> = { nama: "Nama", wa: "Nomor WhatsApp", email: "Email", bisnis: "Nama perusahaan" };

const daftar = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : []);

/** Ubah hasil jawabanKeProfil (kolom bisnis = perusahaan) jadi nilai baris tabel pembeli. */
export function barisPembeli(h: { profil: Record<string, string>; data: Record<string, unknown>; izinBagikan: string[] | null }) {
  const { bisnis, nama, wa, email, jabatan, industri } = h.profil;
  return { nama: nama ?? "", perusahaan: bisnis ?? "", wa: wa ?? null, email: email ?? null, jabatan: jabatan ?? null, industri: industri ?? null, data: h.data, izinBagikan: h.izinBagikan ?? [] };
}

/** Semua kebutuhan pembeli (sedang, rutin, akan), tanpa duplikat; yang sedang dicari didahulukan. */
export function kebutuhanPembeli(data: Record<string, unknown>): { sedang: string[]; rutin: string[]; akan: string[]; semua: string[] } {
  const sedang = daftar(data.sedang), rutin = daftar(data.rutin), akan = daftar(data.akan);
  return { sedang, rutin, akan, semua: [...new Set([...sedang, ...rutin, ...akan])] };
}

export type Penyedia = { id: string; nama: string; bisnis: string; industri: string | null; subIndustri: string | null };

/** Penyedia di Network yang melayani kebutuhan pembeli. Skor 3 sedang dicari, 2 akan dicari, 1 rutin. */
export function penyediaCocok(data: Record<string, unknown>, network: Penyedia[], maks = 8): { p: Penyedia; alasan: string; kebutuhan: string; skor: number }[] {
  const k = kebutuhanPembeli(data);
  const skor = (nama: string) => (k.sedang.includes(nama) ? 3 : k.akan.includes(nama) ? 2 : 1);
  const hasil: { p: Penyedia; alasan: string; s: number; kebutuhan: string }[] = [];
  for (const pen of network) {
    let terbaik: { s: number; nama: string; sub: boolean } | null = null;
    for (const nama of k.semua) {
      const m = KEBUTUHAN[nama];
      if (!m || m.industri !== pen.industri) continue;
      const sub = Boolean(m.sub && pen.subIndustri && m.sub.includes(pen.subIndustri));
      if (m.sub && !sub) continue;
      const s = skor(nama) * 10 + (sub ? 5 : 0);
      if (!terbaik || s > terbaik.s) terbaik = { s, nama, sub };
    }
    if (terbaik) hasil.push({ p: pen, s: terbaik.s, kebutuhan: terbaik.nama, alasan: `Butuh ${kecil(terbaik.nama)}${pen.subIndustri ? `, dia di ${pen.subIndustri}` : ""}` });
  }
  return hasil.sort((a, b) => b.s - a.s).slice(0, maks).map(({ p: pp, alasan, kebutuhan, s }) => ({ p: pp, alasan, kebutuhan, skor: s }));
}

export const ringkasKebutuhan = (data: Record<string, unknown>) => {
  const k = kebutuhanPembeli(data);
  return k.sedang.length ? `Sedang cari: ${k.sedang.join(", ")}` : k.akan.length ? `Akan cari: ${k.akan.join(", ")}` : k.rutin.length ? `Rutin beli: ${k.rutin.join(", ")}` : "Kebutuhan belum diisi";
};

export type { Jawaban };

const depanNama = (n: string) => n.split(" (")[0].trim().split(/\s+/)[0];

/** Pesan Coach ke pembeli (pembeli dulu): menawarkan perkenalan, tanpa kontak penyedia dan tanpa bahas harga. */
export function pesanKenalkan(pembeli: { nama: string }, penyedia: { nama: string; bisnis: string; subIndustri: string | null }, kebutuhan: string) {
  const bidang = penyedia.subIndustri ? ` di bidang ${penyedia.subIndustri.toLowerCase()}` : "";
  return `Halo ${depanNama(pembeli.nama)}, kemarin Anda menyebut kebutuhan ${kecil(kebutuhan)}. Saya kenal ${depanNama(penyedia.nama)} dari ${penyedia.bisnis}${bidang}, orang yang saya percaya. Boleh saya kenalkan lewat WhatsApp? Kalau belum cocok, tidak apa-apa.`;
}
