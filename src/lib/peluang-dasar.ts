import { ATURAN_JEDA_FEE } from "./fitur";
import { butuhRagu } from "./rapikan-dasar";
import { USULAN_LAMA } from "./tahap-peluang";

/** Bagian murni pencari peluang Coach (tanpa database), supaya mudah dites. */
export const JENIS_PELUANG = { jual: "Jual ke dia", kolaborasi: "Kolaborasi", referral: "Pembuka pintu" } as const;
export type JenisPeluang = keyof typeof JENIS_PELUANG;
export type PeluangAI = { i: number; jenis: JenisPeluang; produk: string; alasan: string; langkah: string; skor: number };

const teks = (v: unknown, maks: number) => (typeof v === "string" ? v : "").replace(/\s+/g, " ").replace(/\u2014/g, ",").trim().slice(0, maks);

export type Sesi121Ringkas = { tanggal: string; catatan?: Record<string, string> | null; nextStep?: string | null; cocokJadiKlien?: string | null; siapaDikenal?: string | null };

const HUBUNGAN = ["belum kenal", "baru kenal", "sudah 121, paham bisnisnya", "sudah saling referral"];

/** Catatan 121 terakhir dipadatkan: kata-kata orang itu sendiri paling berguna untuk membaca kebutuhan. */
export function sesiRingkas(x: Sesi121Ringkas) {
  const c = x.catatan ?? {};
  const bagian = Object.entries(c).filter(([, v]) => typeof v === "string" && v.trim()).map(([k, v]) => `${k}: ${v}`);
  if (x.siapaDikenal) bagian.push(`kenal: ${x.siapaDikenal}`);
  if (x.cocokJadiKlien) bagian.push(`cocok jadi klien: ${x.cocokJadiKlien}`);
  // Di depan supaya tidak ikut terpotong kalau isi pembicaraannya panjang.
  if (x.nextStep) bagian.unshift(`next step: ${x.nextStep}`);
  return bagian.length ? `${x.tanggal}. ${bagian.join("; ")}` : "";
}

/** Ringkasan profil untuk AI: hanya yang relevan, tanpa nomor WA atau email. */
export function profilRingkas(p: { nama: string; bisnis: string; industri?: string | null; subIndustri?: string | null; produk?: string | null; mitraSearah?: string | null; pembeliIdeal?: string | null; sedangMencari?: string | null; kota?: string | null; klien?: boolean; kedalaman?: number | null; data?: unknown }, sesi?: Sesi121Ringkas | null) {
  const d = (p.data ?? {}) as Record<string, unknown>;
  const ambil = (k: string) => { const v = d[k]; return Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : ""; };
  // Isian yang mungkin maksudnya mitra tidak dibaca sebagai kebutuhan sampai jelas.
  const ragu = new Set(butuhRagu({ ...p, data: d }).map((x) => x.item));
  const butuh = ambil("butuh").split(",").map((x) => x.trim()).filter((x) => x && !ragu.has(x)).join(", ");
  const o: Record<string, string> = {
    nama: p.nama, bisnis: p.bisnis, industri: [p.industri, p.subIndustri].filter(Boolean).join(" / "), produk: p.produk ?? "",
    pembeli: p.pembeliIdeal ?? "", mencari: p.sedangMencari ?? "", kota: p.kota ?? "", jabatan: ambil("jabatan"), tim: ambil("tim"),
    butuh, mitra_searah: p.mitraSearah ?? "", dicari: ambil("dicari"), market_baru: ambil("market_baru"), punya_akses: [ambil("kenal"), ambil("siapaDikenal")].filter(Boolean).join(", "), masalah: ambil("masalah"), tanda_butuh: ambil("triggerWords"), referral_bagus: ambil("goodReferral") || ambil("good"),
    chapter: ambil("chapter") ? `BNI ${ambil("chapter").replace(/^BNI\s+/i, "")}` : "", status: p.klien ? "sudah klien Coach" : "",
    hubungan: p.kedalaman == null ? "" : (HUBUNGAN[p.kedalaman] ?? ""),
  };
  const r: Record<string, string> = Object.fromEntries(Object.entries(o).map(([k, v]) => [k, teks(v, 300)]).filter(([, v]) => v));
  const c = sesi ? teks(sesiRingkas(sesi), 1000) : "";
  if (c) r.catatan_121_terakhir = c;
  return r;
}

export type Keputusan = { status: string; catatan: string | null; penjelasan?: string | null; produk: string; jenis: string; nama: string; bisnis: string; industri: string | null };

/**
 * Cocokkan hasil AI terbaru dengan peluang yang sudah tercatat untuk orang yang sama.
 * Yang belum diputuskan Coach diperbarui atau ditarik; yang sudah diputuskan tidak disentuh.
 */
export function susunPeluang<T extends { id: string; produk: string; status: string; catatan: string | null }>(ada: T[], hasil: PeluangAI[]) {
  const lama = (x: T) => x.status === "baru" || (x.status === "dilewati" && x.catatan === USULAN_LAMA);
  const sama = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const ubah: { id: string; h: PeluangAI }[] = [], tambah: PeluangAI[] = [];
  for (const h of hasil) {
    const x = ada.filter((r) => sama(r.produk, h.produk));
    if (!x.length) tambah.push(h);
    else if (x.every(lama)) ubah.push({ id: x[0].id, h });
  }
  const dipakai = new Set(ubah.map((x) => x.id));
  return { ubah, tambah, tarik: ada.filter((x) => x.status === "baru" && !dipakai.has(x.id)).map((x) => x.id) };
}

/** Contoh keputusan Coach terbaru, supaya AI belajar seleranya. */
export function teksKeputusan(k: Keputusan[]) {
  if (!k.length) return "";
  const label: Record<string, string> = { dikejar: "DITAWARKAN", ditawarkan: "DITAWARKAN", berhasil: "DEAL", gagal: "LOSS", dilewati: "DILEWATI" };
  return k.map((x) => `- [${label[x.status] ?? x.status}${["dilewati", "gagal"].includes(x.status) && x.catatan ? `: ${x.catatan}` : ""}] ${x.produk} (${x.jenis}) untuk ${x.nama}, ${x.bisnis}${x.industri ? `, ${x.industri}` : ""}${x.penjelasan ? `. Kata Coach: ${x.penjelasan.replace(/\s+/g, " ").slice(0, 160)}` : ""}`).join("\n");
}

export function promptPeluang(brief: string, t: { panduan?: string; pengetahuan?: string; keputusan?: string } = {}) {
  return `Kamu analis business development untuk Coach Dedy Dahlan. Tugasmu mencari peluang bisnis UNTUK COACH SENDIRI dari orang-orang di network-nya. Setiap orang di network bisa menjadi penjual, pembeli, atau penyambung ke penjual dan pembeli lain.${ATURAN_JEDA_FEE}

BISNIS COACH
${brief}
${t.panduan ? `\n${t.panduan}\n` : ""}${t.pengetahuan ? `\nPENGETAHUAN BISNIS (intisari buku sales dari Coach; terapkan sejauh datanya ada, panduan di atas menang bila bertentangan)\n${t.pengetahuan}\n` : ""}${t.keputusan ? `\nKEPUTUSAN COACH TERBARU (pelajari seleranya: tiru pola yang dikejar atau berhasil, hindari pola yang dilewati beserta alasannya)\n${t.keputusan}\n` : ""}

Untuk setiap profil di daftar, cari paling banyak 2 peluang yang benar-benar masuk akal. Tiga jenis:
- "jual": Coach bisa menjual layanan tertentu ke orang ini atau perusahaannya.
- "kolaborasi": orang ini bisa jadi mitra (mitra referral, mitra acara, associate, mitra teknologi, co-host).
- "referral": orang ini bisa membuka pintu ke pembeli ideal Coach (HR Head, owner perusahaan besar, sekolah).
Aturan: hanya pakai data yang tertulis di profil dan catatan 121, jangan mengarang. Kalau tidak ada dasar, lewati profil itu. Perhatikan "hubungan": orang yang belum atau baru kenal tidak diberi peluang jual bernilai tinggi. Sebut produk Coach yang spesifik (misalnya "Team Synergy 1 hari", "Relational Day 1", "AI-lignment workshop", "Lakon untuk sekolah"). Alasan paling banyak dua kalimat: job orang itu yang merujuk datanya, lalu kebutuhan "tersirat" atau "eksplisit". Langkah satu langkah konkret yang ringan (ajak ngobrol, undang acara, minta dikenalkan), boleh ditambah satu pertanyaan untuk Coach tanyakan. Skor 1-100 sesuai panduan. Bahasa Indonesia, tanpa em dash.
Balas JSON: {"peluang":[{"i":nomor profil,"jenis":"jual|kolaborasi|referral","produk":"...","alasan":"...","langkah":"...","skor":70}]}`;
}

/** Saring keluaran AI: nomor profil harus ada, jenis dikenal, teks dipotong, skor 1-100. */
export function rapikanPeluang(x: unknown, jumlah: number): PeluangAI[] {
  const arr = (x && typeof x === "object" && Array.isArray((x as { peluang?: unknown }).peluang) ? (x as { peluang: unknown[] }).peluang : []) as Record<string, unknown>[];
  const per = new Map<number, number>();
  const out: PeluangAI[] = [];
  for (const r of arr) {
    const i = Number(r?.i);
    const jenis = String(r?.jenis ?? "") as JenisPeluang;
    if (!Number.isInteger(i) || i < 0 || i >= jumlah || !(jenis in JENIS_PELUANG)) continue;
    const produk = teks(r.produk, 120), alasan = teks(r.alasan, 500);
    if (!produk || !alasan) continue;
    if ((per.get(i) ?? 0) >= 2) continue;
    per.set(i, (per.get(i) ?? 0) + 1);
    out.push({ i, jenis, produk, alasan, langkah: teks(r.langkah, 400), skor: Math.min(100, Math.max(1, Math.round(Number(r.skor) || 50))) });
  }
  return out;
}
