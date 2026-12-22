import { ATURAN_JEDA_FEE } from "./fitur";
/** Bekal sebelum 121: bagian murni (tanpa database), supaya mudah dites. */

/** Tahap hubungan ala Networking Like a Pro (VCP) dari kedalaman profil. */
export function tahapVCP(kedalaman: number, kenalCoach: boolean): { kode: "V" | "C" | "P"; label: string; saran: string } {
  if (kedalaman >= 3) return { kode: "P", label: "Profitability: sudah saling referral", saran: "Rawat hubungan dan naikkan tingkat rujukan. Boleh minta rujukan dengan gejala yang spesifik." };
  if (kedalaman >= 2) return { kode: "C", label: "Credibility: sudah paham bisnisnya", saran: "Saling ajari gejala rujukan. Boleh bawa satu insight bila ada tanda beli." };
  return { kode: "V", label: kenalCoach ? "Visibility: baru kenal" : "Visibility: belum kenal", saran: "Kenali orangnya dulu dan bantu lebih dulu. Jangan menawarkan atau minta rujukan." };
}

export type IsiBekal = { belumTahu: string[]; insight: string; pertanyaan: string[]; tujuan: string; bantu: string };

export function promptBekal(t: { panduan: string; pengetahuan: string }) {
  return `Kamu menyiapkan bekal singkat untuk Coach Dedy Dahlan sebelum 121 (pertemuan satu lawan satu) dengan seorang anggota network.${ATURAN_JEDA_FEE}
Coach adalah fasilitator dan konsultan pengembangan tim (Mitologi Inspira). Tujuan 121: memperdalam hubungan, memahami bisnis orang itu, dan menemukan peluang untuk Coach atau untuk simpul antar network.

${t.panduan}

PENGETAHUAN BISNIS
${t.pengetahuan}

Dari profil, catatan 121 sebelumnya, peluang, dan janji yang diberikan, susun JSON:
{"belum_tahu":["hal penting yang belum diketahui Coach: tujuan, pencapaian, minat, jaringan, keahlian (GAINS), masalah, pemegang anggaran. Maksimal 3"],
"insight":"satu insight yang menantang asumsi dan relevan untuk bisnis orang itu, format 'Banyak [jenis usaha] mengira X, padahal Y'. Kosongkan kalau tahap hubungan masih Visibility atau tidak ada dasar",
"pertanyaan":["maksimal 3 pertanyaan sesuai tahap: belum ada masalah maka tanya masalah, masalah kecil maka tanya akibatnya, masalah besar maka tanya manfaat kalau beres. Kalimat siap diucapkan, sapa Bapak atau Ibu"],
"tujuan":"satu langkah konkret yang realistis untuk akhir pertemuan (Advance), misalnya jadwal ngobrol dengan pemiliknya, undangan acara tertentu, saling kenalkan satu orang",
"bantu":"satu hal yang bisa Coach berikan lebih dulu: rujukan, perkenalan ke orang di network, informasi. Kosongkan kalau tidak ada dasar"}
Aturan: hanya pakai data yang diberikan, jangan mengarang nama, angka, atau cerita klien. Ringkas. Bahasa Indonesia, tanpa em dash.`;
}

const teks = (v: unknown, maks: number) => (typeof v === "string" ? v : "").replace(/\s+/g, " ").replace(/\u2014/g, ",").trim().slice(0, maks);
const daftar = (v: unknown, n: number, maks: number) => (Array.isArray(v) ? v : []).map((x) => teks(x, maks)).filter(Boolean).slice(0, n);

export function rapikanBekal(x: unknown): IsiBekal | null {
  const o = (x && typeof x === "object" ? x : null) as Record<string, unknown> | null;
  if (!o) return null;
  const b = { belumTahu: daftar(o.belum_tahu, 3, 200), insight: teks(o.insight, 400), pertanyaan: daftar(o.pertanyaan, 3, 250), tujuan: teks(o.tujuan, 250), bantu: teks(o.bantu, 250) };
  return b.belumTahu.length || b.insight || b.pertanyaan.length || b.tujuan ? b : null;
}
