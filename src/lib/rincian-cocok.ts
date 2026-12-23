/**
 * Penjelasan satu simpul untuk Coach: siapa, apa yang cocok, bagaimana memulainya, dan asal skornya.
 * Fungsi murni tanpa AI. Buktinya dibaca dari profil saat ini dengan aturan yang sama seperti lib/cocok.ts.
 */
import { FAKTOR, cariBukti, type Bobot, type Faktor, type ProfilCocok } from "./cocok";

export type PihakCocok = Omit<ProfilCocok, "data"> & { data: unknown };
export type SimpulCocok = { jalur: string; skor: number; faktor: Record<string, number>; alasan: string };
export type Bukti = { judul: string; isi: string; lemah?: boolean };
export type BarisSkor = { faktor: Faktor; label: string; poin: number; maks: number; kenapa: string };

export const LABEL_FAKTOR: Record<Faktor, string> = {
  kecocokan: "Kecocokan bisnis", urgensi: "Kapan dibutuhkan", jalur_kenal: "Kedekatan dengan Coach", wilayah: "Wilayah", riwayat: "Rekam jejak",
};

const data = (p: PihakCocok) => (p.data ?? {}) as Record<string, unknown>;
const depan = (n: string) => n.trim().split(/\s+/)[0];
const potong = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
/** Huruf awal dikecilkan di tengah kalimat, kecuali singkatan seperti "HR". */
const kecil = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const jual = (p: PihakCocok) => kecil(potong(p.produk || p.subIndustri || p.industri || "", 70));

const sebagaiProfil = (p: PihakCocok): ProfilCocok => ({ ...p, data: data(p) });

/** Bukti dibaca dari profil saat ini, dengan mesin yang sama dengan yang membuat usulan. */
export function buktiCocok(m: SimpulCocok, a: PihakCocok, b: PihakCocok, via: { nama: string } | null): Bukti[] {
  const semua = cariBukti(sebagaiProfil(a), sebagaiProfil(b));
  const utama = (x: { jalur: string }) => x.jalur === m.jalur || (m.jalur === "jalur_hangat" && x.jalur === "cocok_langsung");
  // Kalau sudah ada bukti yang lebih kuat, "termasuk target" tidak perlu diulang.
  const hasil: Bukti[] = [...semua.filter(utama), ...semua.filter((x) => !utama(x) && x.jalur !== "cocok_langsung")].map((x) => ({ judul: x.judul, isi: x.isi, lemah: x.gali }));
  if (via) hasil.push({ judul: "Ada yang bisa mengenalkan", isi: `${via.nama} mengenal ${b.bisnis}.` });
  return hasil;
}

/** Langkah nyata sesudah dikenalkan, dan satu pertanyaan untuk memastikan kecocokannya. */
export function caraMulai(m: SimpulCocok, a: PihakCocok, b: PihakCocok): { langkah: string; tanya: string } {
  const [na, nb] = [depan(a.nama), depan(b.nama)];
  const [ja, jb] = [jual(a) || a.bisnis, jual(b) || b.bisnis];
  if (m.jalur === "mitra_searah") return {
    langkah: `Klien ${na} yang butuh ${jb} diarahkan ke ${nb}, dan klien ${nb} yang butuh ${ja} diarahkan ke ${na}.`,
    tanya: `Tanya ke dua-duanya: "Klien Anda biasanya butuh apa lagi yang tidak Anda kerjakan?" Kalau jawabannya mengarah ke satu sama lain, berarti cocok.`,
  };
  if (m.jalur === "influencer") return {
    langkah: `${nb} mengenalkan ${na} saat kliennya butuh ${ja}. Ini jalur rekomendasi, ${nb} bukan pembelinya.`,
    tanya: `Tanya ${nb}: "Untuk ${ja}, biasanya Anda atau klien yang memilih vendornya?"`,
  };
  if (m.jalur === "pembuka_pintu") return {
    langkah: `Minta ${nb} mengenalkan ${na} langsung ke orangnya, bukan hanya memberi nama. ${na} sebaiknya membantu ${nb} lebih dulu.`,
    tanya: `Tanya ${nb}: "Siapa yang paling dekat dengan Anda di sana, dan apa yang sedang dia hadapi?"`,
  };
  if (m.jalur !== "kebutuhan") return {
    langkah: `Kebutuhan ${nb} belum diucapkan, jadi gali dulu. Jangan langsung menawarkan ${ja}.`,
    tanya: `Tanya ${nb}: "Soal ${ja}, apa yang sekarang paling merepotkan, dan pengaruhnya ke usaha?"`,
  };
  return {
    langkah: `${nb} butuh ${ja}, dan ${na} menjualnya. Kenalkan keduanya.`,
    tanya: `Tanya ${nb}: "Untuk ${ja}, sekarang pakai siapa, dan apa yang masih kurang?"`,
  };
}

function kenapaFaktor(f: Faktor, v: number, m: SimpulCocok, a: PihakCocok, b: PihakCocok, via: { nama: string } | null): string {
  const [na, nb] = [depan(a.nama), depan(b.nama)];
  if (f === "kecocokan") return ({
    kebutuhan: "Kebutuhannya ditulis sendiri. Ini bukti paling kuat.", sinyal_beli: "Ada masalah atau perubahan yang cocok, tapi kebutuhannya belum diucapkan.",
    pembuka_pintu: `${nb} punya akses ke orang yang ingin ditemui ${na}.`, influencer: `${nb} bisa merekomendasikan, bukan membeli sendiri.`,
    mitra_searah: v >= 0.75 ? "Bidangnya saling melengkapi, dan salah satu menyebutnya sendiri." : "Bidangnya saling melengkapi, tapi belum disebut keduanya.",
  } as Record<string, string>)[m.jalur] ?? "Baru cocok dengan target, belum ada tanda butuh.";
  if (f === "urgensi") {
    if (["mitra_searah", "influencer", "pembuka_pintu"].includes(m.jalur)) return "Hubungan jangka panjang, tidak ada tenggat.";
    if (m.jalur === "sinyal_beli") return "Ada masalah atau perubahan yang sedang terjadi.";
    return b.urgensi ? `${nb}: ${b.urgensi}.` : `${nb} belum mengisi, jadi dinilai rendah.`;
  }
  if (f === "jalur_kenal") {
    if (a.kenalCoach && b.kenalCoach) return `Coach kenal keduanya. Kedalaman hubungan: ${na} ${Math.max(1, a.kedalaman)} dari 3, ${nb} ${Math.max(1, b.kedalaman)} dari 3.`;
    if (via) return `Lewat ${via.nama}.`;
    return a.kenalCoach || b.kenalCoach ? `Coach baru kenal ${a.kenalCoach ? na : nb}.` : "Coach belum kenal keduanya.";
  }
  if (f === "wilayah") {
    if (v === 0.3 || v === 0.5) return `Wilayah ${[!a.wilayah && na, !b.wilayah && nb].filter(Boolean).join(" dan ") || "salah satu"} belum diisi, jadi dinilai rendah.`;
    return v < 0.5 ? `Berbeda. ${na}: ${potong(a.wilayah ?? "-", 40)}. ${nb}: ${potong(b.wilayah ?? "-", 40)}.` : "Wilayah layanannya bertemu.";
  }
  if (v === 0.5) return `Belum ada hasil perkenalan ${na} sebelumnya.`;
  return data(a).layak === "Ya" ? `${na} ditandai layak dirujuk.` : `Dari hasil perkenalan ${na} sebelumnya.`;
}

/** Pecahan skor per faktor. Jumlah poin selalu sama dengan totalnya. */
export function rincianSkor(m: SimpulCocok, bobot: Bobot, a: PihakCocok, b: PihakCocok, via: { nama: string } | null): { baris: BarisSkor[]; total: number } | null {
  if (!FAKTOR.every((f) => typeof m.faktor?.[f] === "number")) return null;
  const jumlah = FAKTOR.reduce((s, f) => s + bobot[f], 0) || 1;
  const mentah = FAKTOR.map((f) => (100 * bobot[f] * m.faktor[f]) / jumlah);
  const total = Math.round(mentah.reduce((s, x) => s + x, 0));
  const poin = mentah.map(Math.floor);
  const urut = mentah.map((x, i) => [x - Math.floor(x), i] as const).sort((x, y) => y[0] - x[0]);
  for (let i = 0, sisa = total - poin.reduce((s, x) => s + x, 0); i < sisa; i++) poin[urut[i][1]]++;
  return {
    total,
    baris: FAKTOR.map((f, i) => ({ faktor: f, label: LABEL_FAKTOR[f], poin: poin[i], maks: Math.round((100 * bobot[f]) / jumlah), kenapa: kenapaFaktor(f, m.faktor[f], m, a, b, via) })),
  };
}

/** Isian yang kosong dan akan membuat penilaian lebih pasti. */
export function isianKosong(p: PihakCocok): string[] {
  return [!p.produk && "produk", !p.pembeliIdeal && "target pembeli", !p.wilayah && "wilayah", !p.urgensi && "kapan dibutuhkan"].filter((x): x is string => Boolean(x));
}
