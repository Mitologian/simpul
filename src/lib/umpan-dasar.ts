/** Kalimat singkat sesudah tombol selesai diproses. Murni, supaya bisa diuji. */
const POLA: [RegExp, string][] = [
  // Halamannya sendiri langsung berganti atau menampilkan jawaban.
  [/^(kirim|masuk$|lanjut|selesai merekam)/i, ""],
  [/^setuju/i, "Disetujui"],
  [/simpan/i, "Tersimpan"],
  [/rapikan/i, "Data dirapikan"],
  [/hapus/i, "Terhapus"],
  [/gabungkan|^utamakan/i, "Profil digabung"],
  [/ganti link/i, "Link diganti"],
  [/buat link/i, "Link dibuat"],
  [/^(batal|putuskan|tidak jadi)/i, "Dibatalkan"],
  [/jadwalkan/i, "Dijadwalkan"],
  [/tertarik|melewati/i, "Jawaban tercatat"],
  [/tidak cocok|lewati/i, "Dilewati"],
  [/kembalikan|tetap usulkan|buka lagi/i, "Dikembalikan ke usulan"],
  [/cocokkan|^cari/i, "Pencarian selesai"],
  [/riset/i, "Riset selesai"],
  [/impor/i, "Impor selesai"],
  [/^susun/i, "Bekal siap"],
];

/** `khusus` = isi data-kabar. Hasil kosong berarti tombolnya sengaja diam. `alasan` = tombol pilihan alasan di dalam menu Lewati. */
export function kabarSelesai({ khusus, label, alasan }: { khusus?: string; label: string; alasan?: boolean }) {
  if (khusus !== undefined) return khusus;
  if (alasan) return "Dilewati";
  const l = label.replace(/\s+/g, " ").trim();
  return POLA.find(([r]) => r.test(l))?.[1] ?? "Berhasil";
}

/** Aksi bisa menolak dengan status 200, lewat hasil { ok: false } atau alamat tujuan yang membawa pesan galat. */
export function adaGalat(isi: string, tujuan: string | null) {
  if (/"ok":false|"galat":"/.test(isi)) return true;
  const t = tujuan ?? "";
  return /galat|gagal|salah|kosong/i.test(t) || /[?&]minggu=(?!ok\b)/.test(t) || /[?&]cari=\d+:\d+:/.test(t);
}
