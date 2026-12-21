/**
 * Power team (Networking Like a Pro): anggota network yang melayani pembeli yang sama
 * pada satu situasi, tanpa bersaing. Murni, tanpa database.
 */
export type ProfilTim = { id: string; nama: string; bisnis: string; industri: string | null; subIndustri: string | null; produk: string | null; kenalCoach: boolean; klien: boolean; kedalaman: number; data: unknown };

export const SITUASI: { kunci: string; judul: string; pemicu: string; kata: RegExp; acara: string }[] = [
  { kunci: "ekspansi", judul: "Perusahaan yang sedang ekspansi", pemicu: "buka cabang, rekrut banyak orang, manajer baru",
    kata: /rekrut|headhunt|konsultan sdm|software hr|hris|payroll|notaris|akuntan|pajak|agen properti|kontraktor|desain interior|arsitek|asuransi|lawyer|legal/i,
    acara: "Seminar setengah hari untuk pemilik usaha yang mau ekspansi: tiap mitra membawa kliennya, Coach mengisi sesi menyiapkan manajer baru." },
  { kunci: "acara", judul: "Acara dan gathering perusahaan", pemicu: "outing, raker, kick off, gathering tahunan",
    kata: /event|\beo\b|katering|catering|hotel|villa|venue|resort|percetakan|merchandise|souvenir|produksi video|fotograf|dokumentasi|travel|tour/i,
    acara: "Paket gathering bersama: venue, EO, katering, dan merchandise, dengan MBTI Game Day dari Coach sebagai isi acara." },
  { kunci: "pemilik", judul: "Pemilik usaha yang ingin tumbuh", pemicu: "omzet stagnan, pemilik masih turun tangan semua, ganti generasi",
    kata: /business coach|konsultan bisnis|konsultan manajemen|akuntan|pajak|agensi digital|marketing|branding|pr\b|software house|erp|bank/i,
    acara: "Diskusi pemilik usaha bulanan: tiap mitra membawa satu topik, Coach memandu sesi kepemimpinan dan delegasi." },
  { kunci: "pendidikan", judul: "Keluarga dengan anak SMA atau kuliah", pemicu: "anak bingung jurusan, persiapan kuliah",
    kata: /sekolah|kampus|universitas|bimbel|kursus|edtech|konsultan pendidikan|studi luar negeri|psikolog/i,
    acara: "Seminar orang tua soal memilih jurusan: mitra pendidikan mengundang, Coach membawakan Lakon." },
];

const teks = (p: ProfilTim) => [p.industri, p.subIndustri, p.bisnis, p.produk].filter(Boolean).join(" ");
const layak = (p: ProfilTim) => String(((p.data ?? {}) as Record<string, unknown>).layak ?? "");

/** Kelompokkan anggota per situasi. Yang dikenal Coach dan layak dirujuk didahulukan; yang ditandai tidak layak dibuang. */
export function susunPowerTeam(profil: ProfilTim[], maks = 8) {
  return SITUASI.map((s) => {
    const anggota = profil.filter((p) => layak(p) !== "Tidak" && s.kata.test(teks(p)))
      .sort((a, b) => Number(layak(b) === "Ya") - Number(layak(a) === "Ya") || Number(b.klien) - Number(a.klien) || b.kedalaman - a.kedalaman)
      .slice(0, maks);
    return { ...s, anggota };
  }).filter((s) => s.anggota.length >= 2);
}
