/** Alur peluang untuk Coach. Fungsi murni: label, tahap, dan alasan yang tampil di tab Untuk Coach. */
export const STATUS_PELUANG = ["baru", "dikejar", "ditawarkan", "berhasil", "gagal", "dilewati"] as const;
export type StatusPeluang = (typeof STATUS_PELUANG)[number];
/** Masih berjalan, belum ada hasil akhir. */
export const PELUANG_AKTIF: string[] = ["baru", "dikejar", "ditawarkan"];

export const LABEL_PELUANG: Record<StatusPeluang, string> = {
  baru: "Usulan baru", dikejar: "Sedang didekati", ditawarkan: "Menunggu jawaban dia", berhasil: "Berhasil", gagal: "Tidak jadi", dilewati: "Tidak cocok",
};

export const ALASAN_TIDAK_COCOK = ["Terlalu kecil", "Bukan pengambil keputusan", "Produk tidak pas", "Hubungan belum dekat", "Data salah"];
export const ALASAN_TIDAK_JADI = ["Belum butuh", "Harga atau anggaran", "Pilih yang lain", "Waktunya belum pas", "Tidak ada kabar"];

/** "Sudah ditawarkan" dulu pilihan alasan lewati. Yang terlanjur memilihnya dibaca sebagai sudah ditawarkan. */
export function tahapPeluang(x: { status: string; catatan: string | null }): StatusPeluang {
  if (x.status === "dilewati" && x.catatan === "Sudah ditawarkan") return "ditawarkan";
  return (STATUS_PELUANG as readonly string[]).includes(x.status) ? (x.status as StatusPeluang) : "baru";
}

/** Nama tombol hasil akhir mengikuti jenis peluang. */
export const tombolBerhasil = (jenis: string) => (jenis === "jual" ? "Jadi klien" : jenis === "referral" ? "Sudah dikenalkan" : "Jadi kerja sama");
