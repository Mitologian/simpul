/**
 * Form adaptif Simpul. Fungsi murni, tanpa akses database, supaya bisa dipakai
 * di server (validasi) dan di browser (pertanyaan berikutnya menyesuaikan jawaban).
 *
 * Aturan dari Konsep v2 bagian 5:
 * - Maksimal 20 pertanyaan.
 * - Jawaban menentukan pilihan berikutnya (Training lalu Leadership, Communication, dst).
 * - Hanya tanya yang tidak bisa diriset AI. Tanpa data sensitif.
 * - Pintu 121: hanya kolom yang masih kosong.
 */

export type Tipe = "kontak" | "pilihan" | "multi" | "swipe" | "urut" | "teks" | "catatan" | "skor" | "izin";

export type Syarat = {
  /** Hanya untuk klien Coach. */
  klien?: boolean;
  /** Muncul jika jawaban kunci lain termasuk salah satu nilai ini. */
  jawaban?: Record<string, string[]>;
  /** Pilihan diambil dari peta sesuai jawaban kunci lain. Tanpa entri = pertanyaan dilewati. */
  opsiDari?: string;
  peta?: Record<string, string[]>;
  /** swipe: label kiri, kanan, dan tap. */
  kiri?: string;
  kanan?: string;
  tengah?: string;
  /** Tanpa isian "ketik sendiri". */
  tanpaLain?: boolean;
  /** teks: placeholder. */
  petunjuk?: string;
};

export type Pertanyaan = {
  kunci: string;
  teks: string;
  tipe: Tipe;
  opsi: string[];
  syarat: Syarat;
  /** Kolom profil yang diisi. Kosong = disimpan di profiles.data. */
  kolomProfil: string | null;
  urutan: number;
};

export type Jawaban = Record<string, string | string[] | number | boolean | Record<string, string>>;

export const MAKS_PERTANYAAN = 20;
export const KOLOM_KONTAK = ["nama", "wa", "email", "bisnis"] as const;
export const LABEL_KONTAK: Record<string, string> = { nama: "Nama", wa: "Nomor WhatsApp", email: "Email", bisnis: "Nama bisnis" };
export const BAGIAN_IZIN = ["Nama bisnis dan bidang", "Produk dan layanan", "Wilayah", "Nama dan WhatsApp"];

export const BIDANG: Record<string, string[]> = {
  "Interior & properti": ["Desain interior", "Kontraktor", "Pencahayaan", "Furnitur", "Arsitek", "Agen properti"],
  "SDM & pengembangan": ["Training", "Rekrutmen", "Software HR", "Konsultan SDM", "Coaching"],
  "F&B": ["Restoran", "Kafe", "Katering", "Supplier bahan", "Peralatan dapur"],
  "Pemasaran & kreatif": ["Agensi digital", "Produksi video", "Desain grafis", "PR", "Event organizer"],
  "Keuangan & legal": ["Notaris", "Akuntan", "Konsultan pajak", "Asuransi", "Lawyer"],
  "Teknologi": ["Software house", "SaaS", "IT support", "Keamanan siber"],
  "Logistik": ["Last mile", "Gudang", "Freight", "Kurir B2B"],
  "Manufaktur & distribusi": ["Pabrik", "Distributor", "Percetakan", "Kemasan"],
  "Kesehatan & kecantikan": ["Klinik", "Apotek & alkes", "Salon & spa", "Produk kecantikan"],
  "Pendidikan": ["Sekolah", "Kursus", "Bimbel", "Edtech"],
};

export const FOKUS: Record<string, string[]> = {
  Training: ["Leadership", "Communication", "Service excellence", "Sales", "Hard skill"],
  "Desain interior": ["Residensial", "Komersial", "Keduanya"],
  Kontraktor: ["Residensial", "Komersial", "Fit-out kantor", "Renovasi"],
  Kafe: ["1 sampai 3 gerai", "4 sampai 10 gerai", "Lebih dari 10"],
  Restoran: ["1 sampai 3 gerai", "4 sampai 10 gerai", "Lebih dari 10"],
  Rekrutmen: ["Level staf", "Level manajer", "Eksekutif"],
  "Agensi digital": ["Iklan berbayar", "Media sosial", "Website & SEO", "Full service"],
  "Software house": ["Aplikasi mobile", "Web app", "Sistem internal"],
  "Event organizer": ["Acara korporat", "Gathering & outing", "Pameran"],
};

const p = (urutan: number, kunci: string, tipe: Tipe, teks: string, kolomProfil: string | null, opsi: string[] = [], syarat: Syarat = {}): Pertanyaan =>
  ({ kunci, teks, tipe, opsi, syarat, kolomProfil, urutan });

/** Bank pertanyaan awal. Disalin ke tabel questions, lalu AI boleh mengubah. */
export const FORM_DASAR: Pertanyaan[] = [
  p(10, "kontak", "kontak", "Kenalan dulu", "nama"),
  p(20, "industri", "pilihan", "Bidang usaha Anda?", "industri", Object.keys(BIDANG)),
  p(21, "sub", "pilihan", "Lebih spesifik, yang mana?", "subIndustri", [], { opsiDari: "industri", peta: BIDANG }),
  p(22, "fokus", "multi", "Fokus Anda?", null, [], { opsiDari: "sub", peta: FOKUS }),
  p(30, "b2", "swipe", "Siapa pembeli Anda?", "b2", ["B2C", "B2B", "Keduanya"], { kiri: "B2C", kanan: "B2B", tengah: "Keduanya" }),
  p(40, "produk", "teks", "Produk atau layanan utama", "produk", [], { petunjuk: "Satu kalimat saja" }),
  p(50, "pembeli", "multi", "Pembeli ideal: industri mana?", "pembeliIdeal", ["F&B", "Hotel", "Properti", "Manufaktur", "Ritel", "Korporat jasa", "Kesehatan", "Pendidikan", "Pemerintah"]),
  p(51, "pemutus", "pilihan", "Siapa yang biasanya memutuskan membeli?", null, ["Pemilik", "Direktur", "HR", "Procurement", "Marketing", "Lainnya"], { jawaban: { b2: ["B2B", "Keduanya"] } }),
  p(60, "wilayah", "multi", "Wilayah layanan", "wilayah", ["Jabodetabek", "Jawa Barat", "Jawa Tengah & DIY", "Jawa Timur", "Bali", "Sumatra", "Kalimantan", "Sulawesi", "Nasional"]),
  p(70, "nilai", "pilihan", "Kisaran nilai satu transaksi", "nilaiTransaksi", ["Di bawah Rp 10 jt", "Rp 10 jt sampai 50 jt", "Rp 50 jt sampai 250 jt", "Rp 250 jt sampai 1 M", "Di atas Rp 1 M"]),
  p(80, "cari", "multi", "Sedang mencari apa sekarang?", "sedangMencari", ["Klien", "Supplier", "Partner", "Karyawan", "Investor"]),
  p(81, "urgensi", "swipe", "Seberapa mendesak?", "urgensi", ["Sekadar terbuka", "Sekarang", "3 bulan lagi"], { kiri: "Sekadar terbuka", kanan: "Sekarang", tengah: "3 bulan lagi" }),
  p(90, "mitra", "multi", "Mitra Searah: bidang apa yang melayani klien yang sama dengan Anda, sebelum atau sesudah Anda?", "mitraSearah", ["Desain interior", "Arsitek", "Kontraktor", "Furnitur", "Agensi digital", "Event organizer", "Percetakan", "Konsultan pajak", "Akuntan", "Notaris", "Lawyer", "Asuransi", "Training", "Rekrutmen", "Software house", "Logistik", "Katering"]),
  // Tambahan untuk klien Coach
  p(110, "klien_terbaik", "teks", "Klien terbaik Anda", null, [], { klien: true, petunjuk: "Siapa dan kenapa cocok" }),
  p(111, "sinyal", "multi", "Tanda calon pembeli sedang butuh", null, ["Buka cabang", "Menang tender", "Rekrutmen besar", "Renovasi", "Ganti manajemen", "Dapat pendanaan"], { klien: true }),
  p(112, "jangan", "teks", "Jangan dijodohkan dengan", null, [], { klien: true, petunjuk: "Pesaing atau pihak yang dihindari" }),
  p(113, "lama_putus", "pilihan", "Berapa lama pembeli biasanya memutuskan?", null, ["Kurang dari 2 minggu", "2 minggu sampai 2 bulan", "Lebih dari 2 bulan"], { klien: true }),
  p(114, "kapasitas", "pilihan", "Kapasitas lead per bulan", null, ["1 sampai 3", "4 sampai 10", "11 sampai 25", "Lebih dari 25"], { klien: true }),
  p(115, "fee", "pilihan", "Kesepakatan fee", null, ["10% dari nilai deal pertama", "Fee tetap per deal", "Dibahas dengan Coach"], { klien: true }),
  p(200, "izin", "izin", "Izin data", null, BAGIAN_IZIN),
];

const sebagaiDaftar = (v: Jawaban[string] | undefined): string[] =>
  Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : [];

function kunciAsal(q: Pertanyaan): string[] {
  const k = q.syarat.jawaban ? Object.keys(q.syarat.jawaban) : [];
  return q.syarat.opsiDari ? [...k, q.syarat.opsiDari] : k;
}

/** Pertanyaan pilihan yang boleh ditambah jawaban sendiri. */
export const bisaTambah = (q: Pertanyaan) => (q.tipe === "pilihan" || q.tipe === "multi") && !q.syarat.tanpaLain;

/**
 * Gabungkan opsi tambahan Coach ke bank. Kunci "sub" atau "fokus" (opsi dari peta)
 * disimpan sebagai "kunci::induk".
 */
export function pakaiTambahan(bank: Pertanyaan[], tambahan: Record<string, string[]>): Pertanyaan[] {
  return bank.map((q) => {
    if (q.syarat.opsiDari) {
      const peta = { ...(q.syarat.peta ?? {}) };
      for (const [k, v] of Object.entries(tambahan)) {
        const [kunci, induk] = k.split("::");
        if (kunci === q.kunci && induk) peta[induk] = [...new Set([...(peta[induk] ?? []), ...v])];
      }
      return { ...q, syarat: { ...q.syarat, peta } };
    }
    const t = tambahan[q.kunci];
    return t?.length ? { ...q, opsi: [...new Set([...q.opsi, ...t])] } : q;
  });
}

/** Kolom profil yang diisi sebuah pertanyaan. */
export function kolomDari(q: Pertanyaan): string[] {
  if (q.tipe === "kontak") return [...KOLOM_KONTAK];
  return q.kolomProfil ? [q.kolomProfil] : [];
}

export type Opsi = {
  klien?: boolean;
  /** Pintu 121 / link isi: hanya kolom ini. Kosong = form lengkap. */
  kolom?: string[];
};

/**
 * Pertanyaan statis untuk sebuah link (sebelum ada jawaban): saring klien dan kolom.
 * Pertanyaan turunan ikut kalau asalnya ikut. Izin selalu ada.
 */
export function bankUntuk(bank: Pertanyaan[], o: Opsi = {}): Pertanyaan[] {
  const urut = [...bank].sort((a, b) => a.urutan - b.urutan);
  const dasar = urut.filter((q) => !q.syarat.klien || o.klien);
  if (!o.kolom?.length) return dasar;
  const ikut = new Set<string>();
  for (const q of dasar) {
    const langsung = kolomDari(q).some((k) => o.kolom!.includes(k));
    const turunan = kunciAsal(q).some((k) => ikut.has(k));
    if (langsung || turunan || q.tipe === "izin") ikut.add(q.kunci);
  }
  return dasar.filter((q) => ikut.has(q.kunci));
}

/** Pertanyaan yang tampil sekarang, dengan pilihan yang sudah disesuaikan jawaban. */
export function daftarPertanyaan(bank: Pertanyaan[], jawaban: Jawaban): Pertanyaan[] {
  const hasil: Pertanyaan[] = [];
  for (const q of bank) {
    if (q.syarat.jawaban) {
      const cocok = Object.entries(q.syarat.jawaban).every(([k, nilai]) => sebagaiDaftar(jawaban[k]).some((v) => nilai.includes(v)));
      if (!cocok) continue;
    }
    let opsi = q.opsi;
    if (q.syarat.opsiDari) {
      const asal = sebagaiDaftar(jawaban[q.syarat.opsiDari])[0];
      opsi = (asal && q.syarat.peta?.[asal]) || [];
      if (!opsi.length) continue;
    }
    hasil.push({ ...q, opsi });
  }
  // Izin tidak boleh terpotong batas maksimal.
  if (hasil.length <= MAKS_PERTANYAAN) return hasil;
  const izin = hasil.filter((q) => q.tipe === "izin");
  return [...hasil.filter((q) => q.tipe !== "izin").slice(0, MAKS_PERTANYAAN - izin.length), ...izin];
}

export type HasilSimpan = {
  profil: Record<string, string>;
  data: Record<string, unknown>;
  izinBagikan: string[] | null;
  izin: boolean;
  galat: string[];
};

const bersih = (v: unknown, maks = 300) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, maks);

/**
 * Ubah jawaban jadi isian profil. Hanya pertanyaan yang memang tampil yang diterima,
 * dan pilihan harus ada di daftar opsi.
 */
export function jawabanKeProfil(bank: Pertanyaan[], jawaban: Jawaban, kolomKontak: string[] = [...KOLOM_KONTAK]): HasilSimpan {
  const hasil: HasilSimpan = { profil: {}, data: {}, izinBagikan: null, izin: false, galat: [] };
  for (const q of daftarPertanyaan(bank, jawaban)) {
    const v = jawaban[q.kunci];
    if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) {
      if (q.tipe === "izin") hasil.galat.push("Izin data wajib dicentang");
      continue;
    }
    let nilai: string | null = null;
    let simpan: unknown = null;
    switch (q.tipe) {
      case "kontak": {
        const obj = (typeof v === "object" && !Array.isArray(v) ? v : {}) as Record<string, string>;
        for (const k of kolomKontak) {
          const isi = bersih(obj[k], 120);
          if (!isi) continue;
          if (k === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(isi)) { hasil.galat.push("Format email belum benar"); continue; }
          if (k === "wa" && isi.replace(/\D/g, "").length < 8) { hasil.galat.push("Nomor WhatsApp belum benar"); continue; }
          hasil.profil[k] = isi;
        }
        continue;
      }
      case "swipe": {
        const s = bersih(v);
        if (q.opsi.includes(s)) { nilai = s; simpan = s; }
        break;
      }
      // Pilihan dan multi boleh berisi jawaban sendiri ("Lainnya"), dibersihkan dan dibatasi panjangnya.
      case "pilihan": {
        const s = bersih(v, 80);
        if (s) { nilai = s; simpan = s; }
        break;
      }
      case "multi": {
        const d = [...new Set(sebagaiDaftar(v).map((x) => bersih(x, 80)).filter(Boolean))].slice(0, 30);
        if (d.length) { nilai = d.join(", "); simpan = d; }
        break;
      }
      case "urut": {
        const d = sebagaiDaftar(v).filter((x) => q.opsi.includes(x));
        if (d.length) { nilai = d.join(" > "); simpan = d; }
        break;
      }
      case "skor": {
        const n = Math.round(Number(v));
        if (n >= 1 && n <= 5) { nilai = String(n); simpan = n; }
        break;
      }
      case "catatan":
      case "teks": {
        const s = bersih(v, 500);
        if (s) { nilai = s; simpan = s; }
        break;
      }
      case "izin": {
        const d = sebagaiDaftar(v).filter((x) => q.opsi.includes(x));
        hasil.izin = v === true || d.length > 0;
        hasil.izinBagikan = d.length ? d : v === true ? q.opsi : [];
        if (!hasil.izin) hasil.galat.push("Izin data wajib dicentang");
        continue;
      }
    }
    if (nilai === null) continue;
    if (q.kolomProfil) hasil.profil[q.kolomProfil] = nilai;
    else hasil.data[q.kunci] = simpan;
  }
  return hasil;
}
