/**
 * Mesin pencocokan Simpul. Fungsi murni supaya bisa diuji.
 *
 * Lima jalur (Konsep v2 bagian 7): cocok langsung, sinyal beli, Mitra Searah,
 * influencer, jalur hangat. Skor = rata-rata berbobot dari faktor 0..1.
 * Bobot awal = aturan dasar; bergeser setelah data deal cukup (pelajariBobot).
 */

export type ProfilCocok = {
  id: string;
  nama: string;
  bisnis: string;
  industri: string | null;
  subIndustri: string | null;
  produk: string | null;
  pembeliIdeal: string | null;
  wilayah: string | null;
  nilaiTransaksi: string | null;
  sedangMencari: string | null;
  urgensi: string | null;
  mitraSearah: string | null;
  kenalCoach: boolean;
  klien: boolean;
  kedalaman: number;
  data: Record<string, unknown>;
};

export type Jalur = "cocok_langsung" | "sinyal_beli" | "mitra_searah" | "influencer" | "jalur_hangat";
export const FAKTOR = ["kecocokan", "urgensi", "jalur_kenal", "wilayah", "riwayat"] as const;
export type Faktor = (typeof FAKTOR)[number];
export type Bobot = Record<Faktor, number>;
export const BOBOT_DASAR: Bobot = { kecocokan: 0.4, urgensi: 0.15, jalur_kenal: 0.25, wilayah: 0.1, riwayat: 0.1 };

export type Kandidat = {
  aId: string;
  bId: string;
  viaId: string | null;
  jalur: Jalur;
  skor: number;
  faktor: Record<Faktor, number>;
  alasan: string;
  peluang: string;
};

/** Pemberi rekomendasi bagi pembeli sebuah sub-bidang (jalur influencer). */
export const INFLUENCER: Record<string, string[]> = {
  Pencahayaan: ["Desain interior", "Arsitek", "Kontraktor"],
  Furnitur: ["Desain interior", "Arsitek", "Kontraktor"],
  "Supplier bahan": ["Katering", "Restoran", "Kafe"],
  "Peralatan dapur": ["Kontraktor", "Desain interior"],
  "Software HR": ["Konsultan SDM", "Training", "Rekrutmen"],
  Asuransi: ["Akuntan", "Konsultan SDM"],
  Kemasan: ["Agensi digital", "Desain grafis"],
  Katering: ["Event organizer"],
  Percetakan: ["Event organizer", "Agensi digital", "Desain grafis"],
};

const STOP = new Set(["dan", "atau", "yang", "untuk", "di", "ke", "dari", "dengan", "jasa", "usaha", "bisnis", "pt", "cv", "grup", "group", "&"]);
export function kata(s: string | null | undefined): Set<string> {
  return new Set(
    (s ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9& ]+/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w)),
  );
}
const irisan = (a: Set<string>, b: Set<string>) => [...a].filter((x) => b.has(x));
const daftar = (s: string | null) => (s ?? "").split(/,|>/).map((x) => x.trim()).filter(Boolean);

const teksData = (v: unknown) => (Array.isArray(v) ? v.map(String).join(" ") : typeof v === "string" ? v : "");

/** Seberapa jauh B termasuk pembeli ideal A (0..1). */
export function nilaiKecocokan(a: ProfilCocok, b: ProfilCocok) {
  // Market baru yang mau A buka ikut dihitung sebagai target.
  const target = kata(`${a.pembeliIdeal ?? ""} ${teksData(a.data.market_baru)}`);
  const diriB = kata([b.industri, b.subIndustri, b.bisnis, b.produk].join(" "));
  const kena = irisan(target, diriB).length;
  let n = target.size ? Math.min(1, kena / Math.min(2, target.size)) : 0;
  // B sedang mencari sesuatu yang A tawarkan
  const cari = kata(b.sedangMencari);
  if (cari.has("supplier") && a.produk) n = Math.min(1, n + 0.2);
  const tawaranA = kata([a.industri, a.subIndustri, a.produk].join(" "));
  if (irisan(cari, tawaranA).length) n = Math.min(1, n + 0.3);
  // B rutin butuh supplier atau jasa yang A jual
  if (irisan(kata(teksData(b.data.butuh)), tawaranA).length) n = Math.min(1, n + 0.5);
  // B persis mencari yang A tawarkan
  if (irisan(kata(teksData(b.data.dicari)), tawaranA).length) n = Math.min(1, n + 0.3);
  // A menyebut orang seperti B sebagai referral yang bagus
  if (irisan(kata(teksData(a.data.good)), kata([b.industri, b.subIndustri, b.bisnis].join(" "))).length) n = Math.min(1, n + 0.2);
  return n;
}

export function nilaiWilayah(a: ProfilCocok, b: ProfilCocok) {
  const wa = daftar(a.wilayah).map((x) => x.toLowerCase());
  const wb = daftar(b.wilayah).map((x) => x.toLowerCase());
  if (!wa.length || !wb.length) return 0.5;
  if (wa.includes("nasional") || wb.includes("nasional")) return 1;
  return wa.some((x) => wb.includes(x)) ? 1 : 0.1;
}

export function nilaiUrgensi(a: ProfilCocok, b: ProfilCocok) {
  const u = (s: string | null) => (s === "Sekarang" ? 1 : s === "3 bulan lagi" ? 0.6 : s === "Sekadar terbuka" ? 0.3 : 0.4);
  return Math.max(u(a.urgensi), u(b.urgensi));
}

export function nilaiJalurKenal(a: ProfilCocok, b: ProfilCocok, via: ProfilCocok | null) {
  const d = (p: ProfilCocok) => (p.kenalCoach ? 0.5 + 0.5 * (Math.max(1, p.kedalaman) / 3) : 0);
  if (a.kenalCoach && b.kenalCoach) return (d(a) + d(b)) / 2;
  if (via) return 0.6 + 0.4 * (Math.max(1, via.kedalaman) / 3) * 0.5;
  return b.kenalCoach || a.kenalCoach ? 0.3 : 0.1;
}

export function skorDari(f: Record<Faktor, number>, w: Bobot) {
  const total = FAKTOR.reduce((s, k) => s + w[k], 0) || 1;
  return Math.round((100 * FAKTOR.reduce((s, k) => s + w[k] * f[k], 0)) / total);
}

const singkat = (s: string | null, n = 70) => (s ?? "").length > n ? (s ?? "").slice(0, n - 1).trimEnd() + "…" : s ?? "";
const depan = (n: string) => n.trim().split(/\s+/)[0];

export type Konteks = {
  bobot: Bobot;
  /** Siapa di jaringan yang kenal B (dari catatan "siapa dikenal"). */
  kenalan: Map<string, string>;
  /** Tingkat berhasil intro per penjual (0..1), default 0.5. */
  riwayat: Map<string, number>;
  /** Pasangan yang sudah pernah dibuat (kunci `a|b`). */
  sudah: Set<string>;
};

/** Nilai satu pasangan A (penjual) dan B (calon pembeli atau mitra). null kalau tidak layak. */
export function nilaiPasangan(a: ProfilCocok, b: ProfilCocok, semua: Map<string, ProfilCocok>, k: Konteks): Kandidat | null {
  if (a.id === b.id || k.sudah.has(`${a.id}|${b.id}`) || k.sudah.has(`${b.id}|${a.id}`)) return null;
  const jangan = kata(String(a.data.jangan ?? ""));
  if (jangan.size && irisan(jangan, kata(`${b.bisnis} ${b.nama}`)).length) return null;
  // Pesaing langsung: sub-bidang sama
  if (a.subIndustri && a.subIndustri === b.subIndustri) return null;

  const viaId = !b.kenalCoach ? k.kenalan.get(b.id) ?? null : null;
  const via = viaId ? semua.get(viaId) ?? null : null;
  const f: Record<Faktor, number> = {
    kecocokan: nilaiKecocokan(a, b),
    urgensi: nilaiUrgensi(a, b),
    jalur_kenal: nilaiJalurKenal(a, b, via),
    wilayah: nilaiWilayah(a, b),
    riwayat: k.riwayat.get(a.id) ?? 0.5,
  };

  // Tentukan jalur, dari yang paling kuat sinyalnya
  const sinyalA = (Array.isArray(a.data.sinyal) ? a.data.sinyal : []).map(String);
  const sinyalB = (Array.isArray(b.data.sinyal_terdeteksi) ? b.data.sinyal_terdeteksi : []).map(String);
  const sinyal = sinyalA.filter((x) => sinyalB.includes(x));
  const influencer = Boolean(a.subIndustri && b.subIndustri && INFLUENCER[a.subIndustri]?.includes(b.subIndustri));
  const searah = irisan(kata(a.pembeliIdeal), kata(b.pembeliIdeal)).length > 0 && a.industri !== b.industri;
  const mitraDisebut = daftar(a.mitraSearah).slice(0, 3).some((x) => x === b.subIndustri);

  let jalur: Jalur;
  let alasan: string;
  let peluang: string;
  if (sinyal.length && f.kecocokan > 0) {
    jalur = "sinyal_beli";
    f.urgensi = 1;
    alasan = `${b.bisnis} terlihat ${sinyal.join(", ").toLowerCase()}, pemicu beli untuk ${a.bisnis}.`;
    peluang = `${singkat(a.produk) || a.bisnis} untuk kebutuhan baru ${b.bisnis}.`;
  } else if (influencer) {
    jalur = "influencer";
    f.kecocokan = Math.max(f.kecocokan, 0.75);
    alasan = `${depan(b.nama)} (${b.subIndustri}) ikut menentukan vendor ${a.subIndustri?.toLowerCase()} di proyek kliennya.`;
    peluang = `${b.bisnis} merekomendasikan ${a.bisnis} di proyek berikutnya.`;
  } else if (f.kecocokan >= 0.5) {
    jalur = via ? "jalur_hangat" : "cocok_langsung";
    alasan = `${b.bisnis} termasuk pembeli ideal ${a.bisnis} (${singkat(a.pembeliIdeal, 50)})${via ? `, dan ${via.nama} mengenalnya` : ""}.`;
    peluang = `${singkat(a.produk) || "Produk " + a.bisnis} untuk ${b.bisnis}.`;
  } else if (searah || mitraDisebut) {
    jalur = "mitra_searah";
    f.kecocokan = Math.max(f.kecocokan, mitraDisebut ? 0.7 : 0.55);
    alasan = `${a.bisnis} dan ${b.bisnis} membidik pembeli yang sama tanpa bersaing, bisa saling mengoper bola.`;
    peluang = "Saling referral klien.";
  } else return null;

  if (via && jalur !== "jalur_hangat" && !b.kenalCoach) {
    alasan += ` Bisa dikenalkan lewat ${via.nama}.`;
  }
  return { aId: a.id, bId: b.id, viaId: via?.id ?? null, jalur, skor: skorDari(f, k.bobot), faktor: f, alasan, peluang };
}

/**
 * Cari kandidat untuk semua penjual. Klien Coach didahulukan (fee), lalu Mitra Searah di jaringan.
 * Tiap penjual maksimal `perPenjual` kandidat dengan skor minimal `minSkor`.
 */
export function cariKandidat(profil: ProfilCocok[], k: Konteks, o = { perPenjual: 3, minSkor: 55, maks: 30 }): Kandidat[] {
  const semua = new Map(profil.map((p) => [p.id, p]));
  const hasil: Kandidat[] = [];
  const penjual = profil.filter((p) => p.klien || p.kenalCoach).sort((x, y) => Number(y.klien) - Number(x.klien));
  for (const a of penjual) {
    const c = profil
      .map((b) => nilaiPasangan(a, b, semua, k))
      .filter((x): x is Kandidat => x !== null && x.skor >= o.minSkor)
      // bukan klien hanya untuk Mitra Searah (tanpa fee, tetap memperkuat jaringan)
      .filter((x) => a.klien || x.jalur === "mitra_searah")
      .sort((x, y) => y.skor - x.skor)
      .slice(0, o.perPenjual);
    for (const x of c) {
      k.sudah.add(`${x.aId}|${x.bId}`);
      hasil.push(x);
    }
  }
  return hasil.sort((x, y) => y.skor - x.skor).slice(0, o.maks);
}

export const MIN_DEAL_UNTUK_BELAJAR = 5;

/**
 * Skor yang belajar: bandingkan rata-rata faktor di intro yang berhasil dan yang gagal.
 * Bobot hanya bergeser setelah ada cukup deal; perubahan dibatasi supaya stabil.
 */
export function pelajariBobot(hasil: { faktor: Partial<Record<Faktor, number>>; berhasil: boolean }[], lama: Bobot = BOBOT_DASAR): { bobot: Bobot; berubah: boolean } {
  const ok = hasil.filter((h) => h.berhasil);
  const gagal = hasil.filter((h) => !h.berhasil);
  if (ok.length < MIN_DEAL_UNTUK_BELAJAR || !gagal.length) return { bobot: lama, berubah: false };
  const rata = (xs: typeof hasil, f: Faktor) => xs.reduce((s, h) => s + (h.faktor[f] ?? 0.5), 0) / xs.length;
  const mentah = Object.fromEntries(
    FAKTOR.map((f) => {
      const beda = Math.max(-0.5, Math.min(0.5, rata(ok, f) - rata(gagal, f)));
      return [f, Math.max(0.03, BOBOT_DASAR[f] * (1 + beda))];
    }),
  ) as Bobot;
  const total = FAKTOR.reduce((s, f) => s + mentah[f], 0);
  // Campur 50:50 dengan bobot lama supaya tidak melompat
  const bobot = Object.fromEntries(FAKTOR.map((f) => [f, Math.round(((mentah[f] / total) * 0.5 + lama[f] * 0.5) * 1000) / 1000])) as Bobot;
  return { bobot, berubah: FAKTOR.some((f) => bobot[f] !== lama[f]) };
}
