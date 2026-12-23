/**
 * Penjelasan satu simpul untuk Coach: siapa, apa yang cocok, bagaimana memulainya, dan asal skornya.
 * Fungsi murni tanpa AI. Buktinya dibaca dari profil saat ini dengan aturan yang sama seperti lib/cocok.ts.
 */
import { FAKTOR, INFLUENCER, daftar, irisan, kata, sinyalDariMasalah, teksData, type Bobot, type Faktor, type ProfilCocok } from "./cocok";

export type PihakCocok = Omit<ProfilCocok, "data"> & { data: unknown };
export type SimpulCocok = { jalur: string; skor: number; faktor: Record<string, number>; alasan: string };
export type Bukti = { judul: string; isi: string; lemah?: boolean };
export type BarisSkor = { faktor: Faktor; label: string; poin: number; maks: number; kenapa: string };

export const LABEL_FAKTOR: Record<Faktor, string> = {
  kecocokan: "Kecocokan bisnis", urgensi: "Kapan dibutuhkan", jalur_kenal: "Kedekatan dengan Coach", wilayah: "Wilayah", riwayat: "Rekam jejak",
};

/** Kata yang terlalu umum untuk jadi bukti kuat bahwa target dua orang sama. */
const UMUM = new Set("perusahaan orang pemilik owner klien customer pelanggan pembeli besar kecil menengah semua umum lokal nasional indonesia jakarta baru industri pribadi keluarga skala sudah butuh ingin punya mau bisa para kebutuhan corporate company lain lainnya semuanya member bni".split(" "));

const data = (p: PihakCocok) => (p.data ?? {}) as Record<string, unknown>;
const depan = (n: string) => n.trim().split(/\s+/)[0];
const potong = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const kutip = (xs: string[]) => potong([...new Set(xs)].join(", "));
const bidang = (p: PihakCocok) => [...new Set([p.industri, p.subIndustri].filter(Boolean))].join(" / ");
const isian = (v: unknown) => (Array.isArray(v) ? v.map(String).join(", ") : typeof v === "string" ? v : "");
/** Potongan isian yang memuat salah satu kata itu, supaya Coach membaca kalimat aslinya. */
const memuat = (teks: string, kena: string[]) => daftar(teks).filter((x) => irisan(kata(x), new Set(kena)).length);

/** Target pembeli yang sama-sama ditulis dua orang. */
export function targetSama(a: PihakCocok, b: PihakCocok) {
  const kena = irisan(kata(a.pembeliIdeal), kata(b.pembeliIdeal));
  if (!kena.length) return null;
  const kuat = kena.filter((x) => !UMUM.has(x));
  const pakai = kuat.length ? kuat : kena;
  return { a: kutip(memuat(a.pembeliIdeal ?? "", pakai)), b: kutip(memuat(b.pembeliIdeal ?? "", pakai)), kata: pakai, lemah: !kuat.length };
}

/** Huruf awal dikecilkan di tengah kalimat, kecuali singkatan seperti "HR". */
const kecil = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const jual = (p: PihakCocok) => kecil(potong(p.produk || p.subIndustri || p.industri || "", 70));

/** Satu kalimat di kartu: siapa, dan apa persisnya yang sama. */
export function ringkasCocok(m: SimpulCocok, a: PihakCocok, b: PihakCocok): string {
  if (m.jalur !== "mitra_searah") return m.alasan;
  const t = targetSama(a, b);
  const sama = t && !t.lemah ? `Sama-sama membidik ${t.a === t.b ? t.a : t.kata.join(", ")}.`
    : daftar(a.mitraSearah).includes(b.subIndustri ?? "") ? `${depan(a.nama)} menyebut ${b.subIndustri} sebagai mitra searahnya.` : "";
  if (!sama) return t?.lemah ? `Target ${depan(a.nama)} dan ${depan(b.nama)} mirip, tapi baru dari kata umum ("${t.kata.join(", ")}"). Cek dulu sebelum menyetujui.` : m.alasan;
  const [ja, jb] = [jual(a), jual(b)];
  return `${sama}${ja && jb ? ` ${depan(a.nama)} menjual ${ja}, ${depan(b.nama)} menjual ${jb}.` : ""} Bisa saling merujuk klien.`;
}

export function buktiCocok(m: SimpulCocok, a: PihakCocok, b: PihakCocok, via: { nama: string } | null): Bukti[] {
  const [na, nb] = [depan(a.nama), depan(b.nama)];
  const hasil: Bukti[] = [];
  const tawaran = kata([a.industri, a.subIndustri, a.produk].join(" "));

  if (m.jalur === "mitra_searah") {
    const t = targetSama(a, b);
    if (t) hasil.push({
      judul: t.lemah ? "Target mirip, tapi hanya dari kata umum" : "Target pembeli yang sama",
      isi: `${na} membidik "${t.a}". ${nb} membidik "${t.b}".${t.lemah ? ` Yang sama hanya kata "${t.kata.join(", ")}", jadi pastikan dulu.` : ""}`,
      lemah: t.lemah,
    });
    if (b.subIndustri && daftar(a.mitraSearah).includes(b.subIndustri)) hasil.push({ judul: "Disebut sebagai mitra searah", isi: `${na} menulis ${b.subIndustri} sebagai bidang yang melayani klien yang sama. ${nb} ada di bidang itu.` });
    if (a.subIndustri && daftar(b.mitraSearah).includes(a.subIndustri)) hasil.push({ judul: "Disebut balik", isi: `${nb} juga menulis ${a.subIndustri}, bidang ${na}, sebagai mitra searahnya.` });
    if (!hasil.length) hasil.push({ judul: "Target yang sama tidak ditemukan lagi", isi: "Isian target di profil mereka sekarang tidak beririsan. Cek dulu sebelum menyetujui.", lemah: true });
    if (a.subIndustri && b.subIndustri && a.subIndustri !== b.subIndustri) hasil.push({ judul: "Tidak bersaing", isi: `${na} di ${a.subIndustri}, ${nb} di ${b.subIndustri}.` });
  } else {
    const target = `${a.pembeliIdeal ?? ""}, ${isian(data(a).market_baru)}`;
    const kena = irisan(kata(target), kata([b.industri, b.subIndustri, b.bisnis, b.produk].join(" ")));
    if (kena.length) hasil.push({ judul: `${nb} termasuk pembeli yang dicari ${na}`, isi: `${na} membidik "${kutip(memuat(target, kena))}". ${b.bisnis} bergerak di ${bidang(b) || potong(b.produk ?? "bidang itu")}.`, lemah: kena.every((x) => UMUM.has(x)) });
    if (irisan(kata(teksData(data(b).butuh)), tawaran).length) hasil.push({ judul: "Kebutuhan rutin", isi: `${nb} rutin butuh "${potong(isian(data(b).butuh))}". ${na} menjual ${jual(a)}.` });
    if (irisan(kata(teksData(data(b).dicari)), tawaran).length) hasil.push({ judul: "Sedang dicari", isi: `${nb} sedang mencari "${potong(isian(data(b).dicari))}". ${na} menjual ${jual(a)}.` });
    if (irisan(kata(teksData(data(a).good)), kata([b.industri, b.subIndustri, b.bisnis].join(" "))).length) hasil.push({ judul: "Sesuai referral yang diminta", isi: `${na} menyebut referral yang bagus: "${potong(isian(data(a).good))}".` });
    if (m.jalur === "influencer" && a.subIndustri && b.subIndustri && INFLUENCER[a.subIndustri]?.includes(b.subIndustri)) hasil.unshift({ judul: `${nb} bisa merekomendasikan ${na}`, isi: `${b.subIndustri} biasanya ikut memilih vendor ${a.subIndustri.toLowerCase()} untuk proyek kliennya. Ini aturan umum, bukan kata ${nb} sendiri.` });
    if (m.jalur === "sinyal_beli") {
      const masalah = teksData(data(b).masalah);
      const sinyal = [...(Array.isArray(data(b).sinyal_terdeteksi) ? (data(b).sinyal_terdeteksi as unknown[]).map(String) : []), ...sinyalDariMasalah(masalah)];
      const sama = (Array.isArray(data(a).sinyal) ? (data(a).sinyal as unknown[]).map(String) : []).filter((x) => sinyal.includes(x));
      if (sama.length) hasil.unshift({ judul: "Waktunya pas", isi: `${na} bilang pembelinya butuh saat "${kutip(sama)}", dan ${nb} sedang mengalaminya.` });
      if (masalah) hasil.push({ judul: `Dari catatan 121 ${nb}`, isi: `"${potong(masalah, 160)}"` });
    }
  }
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
  return {
    langkah: `${na} menawarkan ${ja} ke ${b.bisnis}.`,
    tanya: `Tanya ${nb}: "Untuk ${ja}, sekarang pakai siapa, dan apa yang masih kurang?"`,
  };
}

function kenapaFaktor(f: Faktor, v: number, m: SimpulCocok, a: PihakCocok, b: PihakCocok, via: { nama: string } | null): string {
  const [na, nb] = [depan(a.nama), depan(b.nama)];
  if (f === "kecocokan") {
    if (m.jalur === "mitra_searah") return v >= 0.7 ? `Bidang ${nb} disebut sebagai mitra searah.` : `${targetSama(a, b)?.lemah ? "Target pembelinya mirip, tapi hanya dari kata umum." : "Target pembelinya beririsan."} Nilai standar mitra searah, karena belum ada yang bilang butuh.`;
    if (m.jalur === "influencer") return `${nb} bisa merekomendasikan, bukan membeli sendiri.`;
    return v >= 0.8 ? "Profil keduanya sangat pas." : "Sebagian isian profilnya pas.";
  }
  if (f === "urgensi") {
    if (m.jalur === "sinyal_beli" && v === 1) return "Ada tanda sedang butuh.";
    const isi = [a.urgensi && `${na}: ${a.urgensi}`, b.urgensi && `${nb}: ${b.urgensi}`].filter(Boolean);
    return isi.length ? isi.join(", ") + "." : "Belum diisi keduanya, jadi dinilai sedang.";
  }
  if (f === "jalur_kenal") {
    if (a.kenalCoach && b.kenalCoach) return `Coach kenal keduanya. Kedalaman hubungan: ${na} ${Math.max(1, a.kedalaman)} dari 3, ${nb} ${Math.max(1, b.kedalaman)} dari 3.`;
    if (via) return `Lewat ${via.nama}.`;
    return a.kenalCoach || b.kenalCoach ? `Coach baru kenal ${a.kenalCoach ? na : nb}.` : "Coach belum kenal keduanya.";
  }
  if (f === "wilayah") {
    if (v === 0.5) return `Wilayah ${[!a.wilayah && na, !b.wilayah && nb].filter(Boolean).join(" dan ") || "salah satu"} belum diisi, jadi dinilai sedang.`;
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
