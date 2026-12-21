/** Bagian murni pencari peluang Coach (tanpa database), supaya mudah dites. */
export const JENIS_PELUANG = { jual: "Jual ke dia", kolaborasi: "Kolaborasi", referral: "Pembuka pintu" } as const;
export type JenisPeluang = keyof typeof JENIS_PELUANG;
export type PeluangAI = { i: number; jenis: JenisPeluang; produk: string; alasan: string; langkah: string; skor: number };

const teks = (v: unknown, maks: number) => (typeof v === "string" ? v : "").replace(/\s+/g, " ").replace(/\u2014/g, ",").trim().slice(0, maks);

/** Ringkasan profil untuk AI: hanya yang relevan, tanpa nomor WA atau email. */
export function profilRingkas(p: { nama: string; bisnis: string; industri?: string | null; subIndustri?: string | null; produk?: string | null; pembeliIdeal?: string | null; sedangMencari?: string | null; kota?: string | null; klien?: boolean; data?: unknown }) {
  const d = (p.data ?? {}) as Record<string, unknown>;
  const ambil = (k: string) => { const v = d[k]; return Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : ""; };
  const o: Record<string, string> = {
    nama: p.nama, bisnis: p.bisnis, industri: [p.industri, p.subIndustri].filter(Boolean).join(" / "), produk: p.produk ?? "",
    pembeli: p.pembeliIdeal ?? "", mencari: p.sedangMencari ?? "", kota: p.kota ?? "", jabatan: ambil("jabatan"), tim: ambil("tim"),
    butuh: ambil("butuh"), dicari: ambil("dicari"), market_baru: ambil("market_baru"), punya_akses: ambil("kenal"), referral_bagus: ambil("goodReferral") || ambil("good"),
    chapter: ambil("chapter") ? `BNI ${ambil("chapter")}` : "", status: p.klien ? "sudah klien Coach" : "",
  };
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, teks(v, 300)]).filter(([, v]) => v));
}

export type Keputusan = { status: string; catatan: string | null; produk: string; jenis: string; nama: string; bisnis: string; industri: string | null };

/** Contoh keputusan Coach terbaru, supaya AI belajar seleranya. */
export function teksKeputusan(k: Keputusan[]) {
  if (!k.length) return "";
  const label: Record<string, string> = { dikejar: "DIKEJAR", berhasil: "BERHASIL", dilewati: "DILEWATI" };
  return k.map((x) => `- [${label[x.status] ?? x.status}${x.status === "dilewati" && x.catatan ? `: ${x.catatan}` : ""}] ${x.produk} (${x.jenis}) untuk ${x.nama}, ${x.bisnis}${x.industri ? `, ${x.industri}` : ""}`).join("\n");
}

export function promptPeluang(brief: string, t: { panduan?: string; pengetahuan?: string; keputusan?: string } = {}) {
  return `Kamu analis business development untuk Coach Dedy Dahlan. Tugasmu mencari peluang bisnis UNTUK COACH SENDIRI dari orang-orang di network-nya.

BISNIS COACH
${brief}
${t.panduan ? `\n${t.panduan}\n` : ""}${t.pengetahuan ? `\nPENGETAHUAN BISNIS TAMBAHAN (dari Coach)\n${t.pengetahuan}\n` : ""}${t.keputusan ? `\nKEPUTUSAN COACH TERBARU (pelajari seleranya: tiru pola yang dikejar atau berhasil, hindari pola yang dilewati beserta alasannya)\n${t.keputusan}\n` : ""}

Untuk setiap profil di daftar, cari paling banyak 2 peluang yang benar-benar masuk akal. Tiga jenis:
- "jual": Coach bisa menjual layanan tertentu ke orang ini atau perusahaannya.
- "kolaborasi": orang ini bisa jadi mitra (referral berkomisi, mitra acara, associate, mitra teknologi, co-host).
- "referral": orang ini bisa membuka pintu ke pembeli ideal Coach (HR Head, owner perusahaan besar, sekolah).
Aturan: hanya pakai data yang tertulis di profil, jangan mengarang. Kalau tidak ada dasar, lewati profil itu. Sebut produk Coach yang spesifik (misalnya "Team Synergy 1 hari", "Relational Day 1", "AI-lignment workshop", "Lakon untuk sekolah"). Alasan satu kalimat yang merujuk data profil. Langkah satu kalimat, ringan (ajak ngobrol, undang acara, minta dikenalkan). Skor 1-100: seberapa besar dan dekat peluangnya. Bahasa Indonesia, tanpa em dash.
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
    const produk = teks(r.produk, 120), alasan = teks(r.alasan, 400);
    if (!produk || !alasan) continue;
    if ((per.get(i) ?? 0) >= 2) continue;
    per.set(i, (per.get(i) ?? 0) + 1);
    out.push({ i, jenis, produk, alasan, langkah: teks(r.langkah, 300), skor: Math.min(100, Math.max(1, Math.round(Number(r.skor) || 50))) });
  }
  return out;
}
