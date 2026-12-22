/**
 * Pembahasan fee dan komisi dijeda sampai Coach membukanya lagi (22 Des 2026).
 * Ubah ke true untuk menampilkan lagi semua pertanyaan, kartu, angka, dan bahasan fee.
 */
export const FEE_AKTIF = false;

/** Aturan yang ditempel ke semua perintah AI selama fee dijeda. */
export const ATURAN_JEDA_FEE = FEE_AKTIF
  ? ""
  : "\nSelama ini pembahasan fee, komisi, dan bagi hasil dijeda: jangan menyebut, menghitung, menyarankan, atau menanyakannya dalam jawaban apa pun.";
