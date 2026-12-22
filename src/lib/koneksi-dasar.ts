/** Halaman koneksi pribadi: kartu mana yang boleh dilihat dan dijawab satu orang. Fungsi murni. */
import { alasanUntuk } from "./pesan-simpul";
import { inisial } from "./format";

export type Sisi = "a" | "b";
type Cocok = { aId: string; bId: string; jalur: string; status: string; jawabA: string; jawabB: string };
type Orang = { nama: string; bisnis: string; industri: string | null; subIndustri: string | null; produk: string | null; wilayah: string | null; izinBagikan: string[] };

export type KartuOptin = { inisial: string; judul: string; subjudul: string; alasan: string; baris: [string, string][] };

export const sisiDi = (m: Pick<Cocok, "aId" | "bId">, pid: string): Sisi | null => (m.bId === pid ? "b" : m.aId === pid ? "a" : null);

/** Kartu terbuka: sudah disetujui Coach, belum dia jawab, dan penyedia (a) baru ditanya setelah yang butuh (b) mau. */
export function bisaJawab(m: Cocok, sisi: Sisi): boolean {
  if (m.status !== "japri") return false;
  return sisi === "b" ? m.jawabB === "belum" : m.jawabB === "mau" && m.jawabA === "belum";
}

/** Status yang dibaca orangnya sendiri di "Koneksi saya". null = tidak ditampilkan. Penolakan pihak lain tidak disebut. */
export function statusKoneksi(m: Cocok, sisi: Sisi): string | null {
  if ((sisi === "a" ? m.jawabA : m.jawabB) !== "mau") return null;
  if (m.status === "japri") return "Menunggu jawaban";
  if (m.status === "grup") return "Sama-sama tertarik. Coach segera membuat grup WhatsApp";
  if (m.status === "dilewati") return "Belum berlanjut saat ini";
  return "Sudah dikenalkan";
}

/** Isi kartu. Hanya bagian yang diizinkan pemilik profil, nomor WhatsApp tidak pernah ditampilkan. */
export function isiKartu(sisi: Sisi, jalur: string, a: Orang, b: Orang): { kartu: KartuOptin; namaLain: string } {
  const lain = sisi === "a" ? b : a;
  const izin = new Set(lain.izinBagikan);
  const tampilNama = izin.has("Nama dan WhatsApp");
  const bidang = [lain.subIndustri, lain.industri].filter(Boolean).join(" · ");
  const baris: [string, string][] = [];
  if (izin.has("Produk dan layanan") && lain.produk) baris.push(["Produk", lain.produk]);
  if (izin.has("Wilayah") && lain.wilayah) baris.push(["Wilayah", lain.wilayah]);
  return {
    kartu: { inisial: inisial(lain.bisnis), judul: lain.bisnis, subjudul: [tampilNama ? lain.nama : null, bidang || null].filter(Boolean).join(" · "), alasan: alasanUntuk(sisi, jalur, a, b), baris },
    namaLain: tampilNama ? lain.nama.trim().split(/\s+/)[0] : lain.bisnis,
  };
}

/** Pesan WhatsApp untuk beberapa kartu sekaligus. */
export function drafKoneksi(nama: string, jumlah: number, url: string) {
  return `Halo ${nama}, saya menemukan ${jumlah > 1 ? `${jumlah} koneksi yang bisa cocok` : "satu koneksi yang bisa cocok"} untuk bisnis Anda. Lihat kartunya di sini, geser kanan kalau tertarik, geser kiri untuk melewati:\n${url}\n\nSalam, Dedy`;
}
