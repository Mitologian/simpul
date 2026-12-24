/** Alur peluang untuk Coach: Usulan → Tawarkan → Deal atau Loss, atau Lewati (masuk arsip). Fungsi murni. */
export const STATUS_PELUANG = ["baru", "ditawarkan", "berhasil", "gagal", "dilewati"] as const;
export type StatusPeluang = (typeof STATUS_PELUANG)[number];
/** Masih berjalan, belum ada hasil akhir. "dikejar" = tahap lama, dibaca sebagai ditawarkan. */
export const PELUANG_AKTIF: string[] = ["baru", "dikejar", "ditawarkan"];
export const PELUANG_DITAWARKAN: string[] = ["dikejar", "ditawarkan"];

export const LABEL_PELUANG: Record<StatusPeluang, string> = {
  baru: "Usulan baru", ditawarkan: "Sedang ditawarkan", berhasil: "Deal", gagal: "Loss", dilewati: "Dilewati",
};

export const ALASAN_LEWATI = ["Terlalu kecil", "Bukan pengambil keputusan", "Produk tidak pas", "Hubungan belum dekat", "Data salah"];
/** Usulan yang belum diputuskan lalu tidak muncul lagi setelah data orangnya berubah. Bukan penilaian Coach, jadi tidak dipelajari AI. */
export const USULAN_LAMA = "Data berubah, usulan diperbarui";
export const ALASAN_LOSS = ["Belum butuh", "Harga atau anggaran", "Pilih yang lain", "Waktunya belum pas", "Tidak ada kabar"];

/** Status lama ikut terbaca: "dikejar", dan alasan lewati "Sudah ditawarkan". */
export function tahapPeluang(x: { status: string; catatan: string | null }): StatusPeluang {
  if (x.status === "dikejar" || (x.status === "dilewati" && x.catatan === "Sudah ditawarkan")) return "ditawarkan";
  return (STATUS_PELUANG as readonly string[]).includes(x.status) ? (x.status as StatusPeluang) : "baru";
}

/** Pilihan hasil di form catatan 121: "" (masih jalan), "berhasil", atau "gagal:alasan". */
export function bacaHasil(v: string): { status: "berhasil" | "gagal"; catatan: string | null } | null {
  if (v === "berhasil") return { status: "berhasil", catatan: null };
  if (v !== "gagal" && !v.startsWith("gagal:")) return null;
  const a = v.slice(6);
  return { status: "gagal", catatan: ALASAN_LOSS.includes(a) ? a : null };
}

export type Kabar = { jadwal?: Date; terlewat?: Date; sesi?: { tanggal: string; inti: string } };
/** Langkah kartu yang sedang ditawarkan, dibaca dari jadwal dan catatan 121, jadi Coach tidak mencatat dua kali. */
export function langkahPeluang(k: Kabar): "terjadwal" | "catat" | "putuskan" | "jadwalkan" {
  return k.jadwal ? "terjadwal" : k.terlewat ? "catat" : k.sesi ? "putuskan" : "jadwalkan";
}
