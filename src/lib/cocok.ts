import { LAYANAN, PEREKOMENDASI, SITUASI_BERSAMA, layananDari, namaLayanan, namaSegmen, segmenDari, tanpaPembeli } from "./konsep-bisnis";

/**
 * Mesin pencocokan Simpul. Fungsi murni supaya bisa diuji.
 *
 * Aturan (23 Des 2026, dari 8 buku sales Coach): simpul hanya ada kalau ada BUKTI bisnis, bukan kata yang sama.
 * - Kebutuhan yang diucapkan paling kuat (SPIN). Industri yang cocok saja belum berarti butuh.
 * - Masalah atau perubahan besar = kebutuhan tersirat, ditandai perlu digali (SPIN, Gap Selling).
 * - Pembuka pintu: satu pihak punya akses ke orang yang ingin ditemui pihak lain (Networking Like a Pro).
 * - Mitra searah: pembeli yang sama DAN bidang yang saling melengkapi (Referral Engine).
 * - Yang tidak layak dirujuk, pesaing, dan yang disebut "tidak cocok" tidak diusulkan.
 * Skor = rata-rata berbobot dari faktor 0..1. Kedekatan dengan Coach menambah skor, tidak pernah menggantikan bukti.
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

export type Jalur = "kebutuhan" | "sinyal_beli" | "pembuka_pintu" | "influencer" | "mitra_searah" | "cocok_langsung" | "jalur_hangat";
export const FAKTOR = ["kecocokan", "urgensi", "jalur_kenal", "wilayah", "riwayat"] as const;
export type Faktor = (typeof FAKTOR)[number];
export type Bobot = Record<Faktor, number>;
export const BOBOT_DASAR: Bobot = { kecocokan: 0.5, urgensi: 0.15, jalur_kenal: 0.15, wilayah: 0.1, riwayat: 0.1 };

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

/** Masalah atau rencana dari catatan 121 menjadi sinyal beli yang sama dengan isian "tanda calon pembeli butuh". */
const GEJALA: [RegExp, string[]][] = [
  [/cabang|gerai baru|outlet baru/i, ["Buka cabang"]],
  [/ekspansi|kota baru|luar kota/i, ["Ekspansi ke kota baru"]],
  [/rekrut|cari karyawan|karyawan baru|tambah orang/i, ["Rekrutmen besar"]],
  [/manajer baru|ganti manajemen|ganti generasi|penerus|direksi baru/i, ["Ganti manajemen"]],
  [/renovasi|bangun kantor|fit.?out/i, ["Renovasi"]],
  [/pindah kantor|kantor baru/i, ["Pindah kantor"]],
  [/dapat (pendanaan|investor)|pendanaan baru|funding/i, ["Dapat pendanaan"]],
  [/tender|proyek besar|kontrak baru/i, ["Menang tender"]],
];

export function sinyalDariMasalah(t: string) {
  return [...new Set(GEJALA.filter(([r]) => r.test(t)).flatMap(([, x]) => x))];
}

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
export const irisan = (a: Set<string>, b: Set<string>) => [...a].filter((x) => b.has(x));
const daftar = (s: string | null) => (s ?? "").split(/,|>/).map((x) => x.trim()).filter(Boolean);

/** Kata yang terlalu umum untuk jadi bukti. */
const UMUM = new Set("perusahaan orang pemilik owner klien customer pelanggan pembeli besar kecil menengah semua umum lokal nasional indonesia jakarta baru industri pribadi keluarga skala sudah belum butuh ingin punya mau bisa para kebutuhan lain lainnya member bni sering susah sulit cari kurang banyak tidak ada lagi sedang masih karena kalau kami saya mereka tim kerja produk layanan".split(" "));

/** Gabungan beberapa isian. Data impor 121 memakai nama kolom lama, jadi keduanya dibaca. */
const isian = (p: Pick<ProfilCocok, "data">, ...k: string[]) => k.map((x) => { const v = (p.data as Record<string, unknown> | null)?.[x]; return Array.isArray(v) ? v.map(String).join(", ") : typeof v === "string" ? v : ""; }).filter(Boolean).join(", ");
const kutip = (t: string, n = 90) => { const x = t.replace(/\s+/g, " ").trim(); return x.length > n ? x.slice(0, n - 1).trimEnd() + "…" : x; };
const sama = (a: Set<string>, b: Set<string>) => new Set([...a].filter((x) => b.has(x)));
const ada = (x: Set<string>) => x.size > 0;
const depan = (n: string) => n.trim().split(/\s+/)[0];

/** Bidang utama seseorang: dari klasifikasinya, atau dari produk kalau klasifikasinya tidak dikenali. */
export function layananUtama(p: { bisnis: string; subIndustri?: string | null; produk?: string | null }) {
  const utama = layananDari(p.subIndustri ?? "");
  return ada(utama) ? utama : layananDari(tanpaPembeli(p.produk ?? "") + " " + p.bisnis);
}
export const layananDijual = (p: ProfilCocok) => new Set([...layananUtama(p), ...layananDari(tanpaPembeli(p.produk ?? ""))]);
/** Segmen usaha dia sendiri. Jabatan (HRD, procurement) dan nama kelompok bidang seperti "Interior & properti" tidak dihitung. */
const segmenDiri = (p: ProfilCocok) => {
  const x = segmenDari(p.subIndustri ? `${p.subIndustri} ${p.bisnis}` : `${(p.industri ?? "").replace(/interior & properti/i, "")} ${p.bisnis}`);
  for (const k of ["hrd", "procurement", "investor"]) x.delete(k);
  return x;
};
const targetPembeli = (p: ProfilCocok) => segmenDari([p.pembeliIdeal, isian(p, "market_baru", "contoh_klien", "contohKlien", "klien_terbaik")].join(" "));

/** Pembacaan konsep satu profil disimpan, supaya membandingkan ribuan pasangan tidak mengulang pencarian kata. */
function ingat<T>(hitung: (p: ProfilCocok) => T) {
  const simpan = new WeakMap<ProfilCocok, T>();
  return (p: ProfilCocok): T => {
    if (simpan.has(p)) return simpan.get(p)!;
    const v = hitung(p);
    simpan.set(p, v);
    return v;
  };
}

const ORANG = /pemilik|owner|direktur|manajer|\bhrd\b|klien|pembeli|customer|pelanggan/i;
/** Isian "siapa yang dicari" bisa berarti pembeli atau supplier, tergantung yang dia pilih. */
function yangDicari(p: ProfilCocok) {
  const cari = p.sedangMencari ?? "", teks = isian(p, "dicari");
  const orang = /klien|investor/i.test(cari) || (!cari && ORANG.test(teks));
  const supplier = !ORANG.test(teks) && (/supplier|partner/i.test(cari) || (!cari && !orang));
  return { layanan: new Set([...(supplier ? layananDari(teks) : []), ...(/karyawan/i.test(cari) ? ["rekrutmen"] : [])]), orang: orang ? segmenDari(teks) : new Set<string>(), teks: teks || cari };
}

/**
 * Satu bukti bisnis. `ringkas` aman dibaca siapa saja. `isi` untuk Coach dan boleh mengutip profil atau catatan 121.
 * `gali` = kebutuhan tersirat, perlu ditanya dulu sebelum menawarkan apa pun.
 */
export type BuktiCocok = { jalur: Jalur; kuat: number; judul: string; ringkas: string; isi: string; gali?: boolean };

/** Isian "sering dibeli" sudah jelas: diputuskan Coach, atau diisi lewat kalimat "Bisnis apa yang jasa atau produknya sering Anda beli?". Tanda "form" dari kalimat sebelumnya tidak dihitung, karena masih sering salah paham. */
export const DICEK_FORM = "form2";
export const sudahDicek = (p: { data?: Record<string, unknown> | null }) => ["coach", DICEK_FORM].includes(String(p.data?.butuh_dicek ?? ""));

/** Yang sering dibeli. Yang juga ditulis sebagai mitra, atau bidangnya sendiri, tidak dihitung sebagai kebutuhan sampai dicek, karena sering salah paham. */
function butuhPasti(p: ProfilCocok) {
  const x = layananDari(isian(p, "butuh"));
  if (!sudahDicek(p)) for (const k of [...layananDari(p.mitraSearah ?? ""), ...layananUtama(p)]) x.delete(k);
  return x;
}

const konsep = ingat((p) => {
  const masalah = isian(p, "masalah"), dicari = yangDicari(p);
  return {
    utama: layananUtama(p), jual: layananDijual(p), diri: segmenDiri(p), target: targetPembeli(p), dicari, masalah,
    butuh: butuhPasti(p), layananMasalah: layananDari(masalah),
    kataMasalah: kata(masalah), kataPemicu: [...kata(isian(p, "trigger", "triggerWords"))].filter((x) => !UMUM.has(x)),
    sinyal: [...(Array.isArray(p.data?.sinyal_terdeteksi) ? p.data.sinyal_terdeteksi : []).map(String), ...sinyalDariMasalah(masalah)],
    ingin: new Set([...segmenDari(isian(p, "good", "goodReferral")), ...dicari.orang]),
    akses: segmenDari(isian(p, "kenal", "siapaDikenal", "contoh_klien", "contohKlien")),
    mitra: layananDari(p.mitraSearah ?? ""), wilayah: daftar(p.wilayah).map((x) => x.toLowerCase()),
    jangan: kata(String(p.data?.jangan ?? "")), nama: kata(`${p.bisnis} ${p.nama}`), bad: isian(p, "bad", "badReferral"),
  };
});

/** Semua bukti bahwa `a` (penyedia) dan `b` pantas dikenalkan, dari yang paling kuat. */
export function cariBukti(a: ProfilCocok, b: ProfilCocok): BuktiCocok[] {
  const [na, nb] = [depan(a.nama), depan(b.nama)];
  const A = konsep(a), B = konsep(b), jualA = A.jual;
  const produkA = singkat(a.produk, 60) || a.subIndustri || a.bisnis;
  const h: BuktiCocok[] = [];

  // 1. Kebutuhan yang diucapkan
  const dicariB = B.dicari;
  const kini = sama(dicariB.layanan, jualA), rutin = sama(B.butuh, jualA);
  if (ada(kini)) h.push({ jalur: "kebutuhan", kuat: 1, judul: `${nb} sedang mencari yang dijual ${na}`, ringkas: `${b.bisnis} sedang mencari ${namaLayanan(kini)}, dan itu yang dijual ${a.bisnis}.`, isi: `Isian ${nb}: "${kutip(dicariB.teks)}". ${na} menjual ${produkA}.` });
  if (ada(rutin)) h.push({ jalur: "kebutuhan", kuat: 0.85, judul: `${nb} sering membelinya`, ringkas: `${b.bisnis} sering membeli ${namaLayanan(rutin)}, dan itu yang dijual ${a.bisnis}.`, isi: `${nb} menulis sering membeli ${namaLayanan(rutin)}. ${na} menjual ${produkA}. Dia mungkin sudah punya langganan.` });

  // 2. Kebutuhan tersirat: masalah atau perubahan yang sedang terjadi
  const masalah = B.masalah;
  const targetA = A.target, diriB = B.diri, target = sama(targetA, diriB);
  const sinyal = (Array.isArray(a.data.sinyal) ? a.data.sinyal : []).map(String).filter((x) => B.sinyal.includes(x));
  // Tanda saja tidak cukup kalau A sudah menyebut targetnya dan B bukan salah satunya.
  if (sinyal.length && (ada(target) || !ada(targetA))) h.push({ jalur: "sinyal_beli", gali: true, kuat: ada(target) ? 0.8 : 0.6, judul: "Waktunya pas", ringkas: `${b.bisnis} sedang ${sinyal.join(", ").toLowerCase()}, saat yang biasanya membutuhkan ${produkA}.`, isi: `${na} bilang pembelinya butuh saat "${sinyal.join(", ")}", dan ${nb} sedang mengalaminya.${masalah ? ` Dari catatan 121: "${kutip(masalah, 140)}".` : ""}` });
  const soal = sama(B.layananMasalah, jualA);
  const pemicu = A.kataPemicu.filter((x) => B.kataMasalah.has(x));
  if (ada(soal) || pemicu.length >= 2) h.push({ jalur: "sinyal_beli", gali: true, kuat: ada(soal) ? 0.75 : 0.7, judul: `Masalah ${nb} ada di bidang ${na}`, ringkas: `${a.bisnis} biasa membantu situasi seperti yang sedang dihadapi ${b.bisnis}.`, isi: `Dari catatan 121 ${nb}: "${kutip(masalah, 160)}". ${na} menjual ${produkA}.` });

  // 3. Pembuka pintu: B punya akses ke orang yang ingin ditemui A
  const inginA = A.ingin, aksesB = B.akses;
  const pintu = sama(inginA, aksesB);
  if (ada(pintu)) h.push({ jalur: "pembuka_pintu", kuat: 0.8, judul: `${nb} bisa membukakan pintu`, ringkas: `${nb} punya akses ke ${namaSegmen(pintu)}, yang ingin ditemui ${na}.`, isi: `${na} ingin bertemu: "${kutip(isian(a, "good", "goodReferral") || A.dicari.teks)}". Akses atau klien ${nb}: "${kutip(isian(b, "kenal", "siapaDikenal") || isian(b, "contoh_klien", "contohKlien"))}".` });

  // 4. Perekomendasi: B ikut memilihkan vendor untuk kliennya
  const utamaA = A.utama, utamaB = B.utama, sebutA = A.mitra, sebutB = B.mitra;
  const rekom = [...utamaA].flatMap((x) => (PEREKOMENDASI[x] ?? []).filter((y) => utamaB.has(y)).map((y) => [x, y]));
  if (rekom.length) h.push({ jalur: "influencer", kuat: sama(sebutA, utamaB).size ? 0.8 : 0.7, judul: `${nb} bisa merekomendasikan ${na}`, ringkas: `${nb} (${LAYANAN[rekom[0][1]].nama}) sering ikut memilihkan vendor ${LAYANAN[rekom[0][0]].nama} untuk kliennya.`, isi: `Bidang ${LAYANAN[rekom[0][1]].nama} biasanya ikut menentukan vendor ${LAYANAN[rekom[0][0]].nama}. Ini pola umum di bidangnya, belum dipastikan ke ${nb}.` });

  // 5. Mitra searah: pembeli sama DAN bidang saling melengkapi
  const targetSama = sama(targetA, B.target);
  const aSebutB = sama(sebutA, utamaB), bSebutA = sama(sebutB, utamaA);
  const situasi = SITUASI_BERSAMA.find((s) => s.layanan.some((x) => utamaA.has(x)) && s.layanan.some((x) => utamaB.has(x)));
  const kuat = ada(aSebutB) && ada(bSebutA) ? 0.85 : ada(aSebutB) || ada(bSebutA) ? (ada(targetSama) ? 0.75 : 0.6) : situasi && ada(targetSama) ? 0.6 : 0;
  if (kuat) {
    const sebut = [ada(aSebutB) && `${na} menyebut ${namaLayanan(aSebutB)} sebagai mitra searahnya, bidang ${nb}.`, ada(bSebutA) && `${nb} menyebut ${namaLayanan(bSebutA)}, bidang ${na}.`].filter(Boolean).join(" ");
    const pembeli = ada(targetSama) ? `Sama-sama melayani ${namaSegmen(targetSama)}.` : "";
    const saat = situasi ? `Klien yang sedang ${situasi.nama} biasanya butuh keduanya.` : "";
    h.push({ jalur: "mitra_searah", kuat, judul: ada(targetSama) ? "Pembeli sama, bidang saling melengkapi" : "Bidang saling melengkapi", ringkas: [pembeli || sebut, saat || `${na} menjual ${produkA}, ${nb} menjual ${singkat(b.produk, 60) || b.subIndustri || b.bisnis}.`].join(" "), isi: [pembeli, sebut, saat].filter(Boolean).join(" ") });
  }

  // 6. Hanya cocok dengan target. Belum ada tanda butuh, jadi paling lemah.
  const dicariA = sama(A.dicari.orang, diriB);
  if (ada(dicariA) || ada(target)) h.push({ jalur: "cocok_langsung", gali: true, kuat: ada(dicariA) ? 0.65 : 0.5, judul: `${nb} termasuk pembeli yang ${ada(dicariA) ? "sedang " : ""}dicari ${na}`, ringkas: `${b.bisnis} termasuk ${namaSegmen(ada(dicariA) ? dicariA : target)}, target ${a.bisnis}.`, isi: `${na} membidik ${namaSegmen(ada(dicariA) ? dicariA : target)}, dan ${nb} ada di bidang itu. Belum ada tanda ${nb} sedang butuh.` });

  return h.sort((x, y) => y.kuat - x.kuat);
}

/** Pesaing: bidang utama yang satu tercakup oleh yang lain. */
export function pesaing(a: ProfilCocok, b: ProfilCocok) {
  if (a.subIndustri && a.subIndustri.trim().toLowerCase() === b.subIndustri?.trim().toLowerCase()) return true;
  const x = konsep(a).utama, y = konsep(b).utama, s = sama(x, y).size;
  return s > 0 && s === Math.min(x.size, y.size);
}

/** B termasuk "referral yang tidak cocok" menurut A. */
function tidakDiinginkan(a: ProfilCocok, b: ProfilCocok) {
  const bad = konsep(a).bad, d = b.data;
  return (/usaha mikro/i.test(bad) && d.tim === "1 sampai 5") || (/startup awal/i.test(bad) && d.lama === "Kurang dari 1 tahun")
    || (/luar wilayah/i.test(bad) && nilaiWilayah(a, b) === 0.1) || (/pemerintah/i.test(bad) && konsep(b).diri.has("pemerintah"));
}

export function nilaiWilayah(a: ProfilCocok, b: ProfilCocok) {
  const wa = konsep(a).wilayah, wb = konsep(b).wilayah;
  if (!wa.length || !wb.length) return 0.3; // belum diisi bukan nilai plus
  if (wa.includes("nasional") || wb.includes("nasional")) return 1;
  return wa.some((x) => wb.includes(x)) ? 1 : 0.1;
}

/** Hanya kebutuhan pihak yang membeli yang dihitung. Belum diisi dinilai rendah, bukan sedang. */
export function nilaiUrgensi(b: Pick<ProfilCocok, "urgensi">) {
  const u = b.urgensi;
  return u === "Sekarang" ? 1 : u === "Dalam 1 bulan" ? 0.8 : u === "3 bulan lagi" ? 0.6 : u === "Sekadar terbuka" ? 0.3 : 0.2;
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
  const jangan = konsep(a).jangan;
  if (jangan.size && irisan(jangan, konsep(b).nama).length) return null;
  // Saringan: Coach tidak berani merujuk klien ke A.
  if (String(a.data.layak ?? "") === "Tidak") return null;
  if (pesaing(a, b)) return null;

  const viaId = !b.kenalCoach ? k.kenalan.get(b.id) ?? null : null;
  const via = viaId ? semua.get(viaId) ?? null : null;
  const membeli = (x: Jalur) => ["kebutuhan", "sinyal_beli", "cocok_langsung"].includes(x);
  const bukti = cariBukti(a, b).filter((x) => {
    // Saling merujuk hanya kalau dua-duanya layak dirujuk.
    if (x.jalur === "mitra_searah" && String(b.data.layak ?? "") === "Tidak") return false;
    if (membeli(x.jalur) && tidakDiinginkan(a, b)) return false;
    // Cocok dengan target saja belum berarti butuh: hanya untuk klien Coach, dan harus ada jalan masuk yang hangat.
    if (x.jalur === "cocok_langsung" && x.kuat <= 0.5) return a.klien && (Boolean(via) || (b.kenalCoach && b.kedalaman >= 2));
    return true;
  });
  // Prospek yang belum dikenal siapa pun hanya dicarikan untuk klien Coach.
  if (!bukti.length || (!b.kenalCoach && !a.klien)) return null;

  const inti = bukti[0];
  // Bukti lain yang berbeda jenis menguatkan, tapi tidak mengubah bukti lemah jadi kuat.
  const lain = new Set(bukti.slice(1).map((x) => x.jalur).filter((x) => x !== inti.jalur)).size;
  const f: Record<Faktor, number> = {
    kecocokan: Math.min(1, Math.round((inti.kuat + 0.05 * lain) * 100) / 100),
    urgensi: inti.jalur === "sinyal_beli" ? Math.max(0.7, nilaiUrgensi(b)) : membeli(inti.jalur) ? nilaiUrgensi(b) : 0.3,
    jalur_kenal: nilaiJalurKenal(a, b, via),
    wilayah: nilaiWilayah(a, b),
    riwayat: Math.min(1, (k.riwayat.get(a.id) ?? 0.5) + (a.data.layak === "Ya" ? 0.3 : 0)),
  };
  const jalur: Jalur = inti.jalur === "cocok_langsung" && via ? "jalur_hangat" : inti.jalur;
  // Alasan tanpa kutipan catatan 121. Rinciannya hanya di halaman Coach.
  const alasan = inti.ringkas + (via ? ` Bisa dikenalkan lewat ${via.nama}.` : "");
  let peluang = inti.gali ? `Perlu digali dulu: tanya ${depan(b.nama)} soal kebutuhannya sebelum menawarkan apa pun.`
    : jalur === "mitra_searah" ? "Saling referral klien." : jalur === "pembuka_pintu" ? `Minta ${depan(b.nama)} mengenalkan ${depan(a.nama)} langsung, bukan hanya memberi nama.`
    : jalur === "influencer" ? `${depan(b.nama)} merekomendasikan ${a.bisnis} di proyek kliennya.` : `${singkat(a.produk) || a.bisnis} untuk ${b.bisnis}.`;
  // Catatan internal untuk Coach (tidak tampil di halaman opt-in).
  if (!a.klien && a.data.layak !== "Ya") peluang += ` ${depan(a.nama)} belum ditandai layak dirujuk, cek dulu kualitasnya.`;
  return { aId: a.id, bId: b.id, viaId: via?.id ?? null, jalur, skor: skorDari(f, k.bobot), faktor: f, alasan, peluang };
}

export const MIN_SKOR = 55;

/**
 * Cari kandidat untuk semua orang yang dikenal Coach, klien didahulukan.
 * Sedikit tapi kuat: tiap orang maksimal `perPenjual` usulan, sebagai penyedia maupun sebagai pihak kedua.
 */
export function cariKandidat(profil: ProfilCocok[], k: Konteks, o = { perPenjual: 3, minSkor: MIN_SKOR, maks: 12 }): Kandidat[] {
  const semua = new Map(profil.map((p) => [p.id, p]));
  const hasil: Kandidat[] = [];
  const penjual = profil.filter((p) => p.klien || p.kenalCoach).sort((x, y) => Number(y.klien) - Number(x.klien));
  const semuaPasangan = penjual.flatMap((a) => profil.map((b) => nilaiPasangan(a, b, semua, k)))
    .filter((x): x is Kandidat => x !== null && x.skor >= o.minSkor)
    .sort((x, y) => Number(semua.get(y.aId)?.klien) - Number(semua.get(x.aId)?.klien) || y.skor - x.skor);
  const nA = new Map<string, number>(), nB = new Map<string, number>();
  for (const x of semuaPasangan) {
    if (hasil.length >= o.maks) break;
    // Pasangan yang sama bisa muncul dari dua arah. Yang skornya lebih tinggi menang.
    if (k.sudah.has(`${x.aId}|${x.bId}`) || k.sudah.has(`${x.bId}|${x.aId}`)) continue;
    if ((nA.get(x.aId) ?? 0) >= o.perPenjual || (nB.get(x.bId) ?? 0) >= o.perPenjual) continue;
    nA.set(x.aId, (nA.get(x.aId) ?? 0) + 1); nB.set(x.bId, (nB.get(x.bId) ?? 0) + 1);
    k.sudah.add(`${x.aId}|${x.bId}`);
    hasil.push(x);
  }
  return hasil.sort((x, y) => y.skor - x.skor);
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

/**
 * Acuan fee simpul (Million Dollar Consulting), dari nilai proyek pertama:
 * nama saja 5-10%, perkenalan kredibel 10-15%, perkenalan yang langsung jadi 15-20%.
 * Simpul selalu japri lalu grup bertiga, jadi minimal perkenalan kredibel.
 */
export function saranFee(m: { jalur: string; viaId: string | null; status: string }) {
  const lewat = m.viaId ? " Karena lewat perantara, sebagian bisa dibagi ke perantara." : "";
  if (m.status === "deal") return `Acuan: perkenalan yang langsung jadi 15 sampai 20% dari proyek pertama, perkenalan kredibel 10 sampai 15%.${lewat}`;
  return `Acuan: perkenalan kredibel lewat grup bertiga 10 sampai 15% dari proyek pertama. Sampaikan terbuka sebagai pelengkap, bukan alasan utama.${lewat}`;
}
