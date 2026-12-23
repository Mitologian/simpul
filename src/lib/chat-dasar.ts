/** Chat asisten yang tampil di layar. Tanpa server, supaya bisa diuji. Chat lama hanya disembunyikan, tidak dihapus. */
export const MAKS_CHAT = 20;
export const LANGKAH_LAMA = 20;
export const MAKS_LAMA = 200;
const SEHARI = 24 * 3600_000;

/** Chat sebelum waktu ini disembunyikan: lebih dari 24 jam, atau sebelum Coach menekan "Chat baru". */
export const batasChat = (mulai: string | null, kini: Date) => new Date(Math.max(kini.getTime() - SEHARI, mulai ? Date.parse(mulai) || 0 : 0));

/** Berapa pesan lama yang diminta lewat alamat (?lama=). */
export const jumlahLama = (v: unknown) => Math.min(MAKS_LAMA, Math.max(0, Math.floor(Number(v)) || 0));

/** `baris` urut dari yang terbaru. Hasilnya urut dari yang terlama, siap ditampilkan. */
export function potongChat<T extends { createdAt: Date }>(baris: T[], batas: Date, lama: number): { tampil: T[]; adaLama: boolean } {
  const baru = Math.min(MAKS_CHAT, baris.filter((x) => x.createdAt > batas).length);
  return { tampil: baris.slice(0, baru + lama).reverse(), adaLama: baris.length > baru + lama };
}
