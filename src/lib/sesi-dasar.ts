/** Catatan per pertemuan: 121 lanjutan dan obrolan di luar 121. Fungsi murni. */

/** Isi pertemuan paling panjang, dalam huruf. */
export const MAKS_ISI = 8000;

/** Kolom yang melebur jadi satu esai "dibahas". kabar, peluang, dan notes berasal dari catatan versi lama. */
export const KUNCI_ESAI = ["dibahas", "kabar", "peluang", "notes"] as const;

/** Isi pembicaraan sebagai satu teks. Catatan versi lama yang terpisah kolom digabung supaya tidak ada yang hilang. */
export function esaiSesi(c: Record<string, string> | null | undefined): string {
  const awalan = { dibahas: "", kabar: "Kabar baru: ", peluang: "Peluang: ", notes: "" };
  return KUNCI_ESAI.filter((k) => c?.[k]?.trim()).map((k) => awalan[k] + c![k].trim()).join("\n");
}

/** Ringkas untuk daftar: esai, atau masalah yang disebut kalau catatan lama tidak punya esai. */
export const intiSesi = (c: Record<string, string> | null | undefined) => esaiSesi(c) || c?.masalah?.trim() || "";

export const LABEL_SESI: Record<string, string> = {
  selesai: "Langkah yang sudah selesai",
  masalah: "Masalah yang disebut", minat: "Tujuan atau minat", layak: "Layak dirujuk", bread: "Bread", cheese: "Cheese", meat: "Meat", trigger: "Kata pemicu",
  sphere: "Mitra searah", klien: "Contoh klien", good: "Referral bagus", bad: "Referral tidak cocok",
};

/** sumber "update" = obrolan di luar 121 resmi. Tidak dihitung ke target 4 per minggu. */
export const SUMBER_UPDATE = "update";

/** Judul tiap pertemuan, urut seperti masukan: "121 ke-2" atau "Obrolan di luar 121". Masukan terbaru dulu. */
export function judulSesi(sesi: { sumber: string }[]): string[] {
  let n = sesi.filter((x) => x.sumber !== SUMBER_UPDATE).length;
  return sesi.map((x) => (x.sumber === SUMBER_UPDATE ? "Obrolan di luar 121" : `121 ke-${n--}`));
}

/** Janji diketik satu per baris. */
export const pecahJanji = (t: string) => [...new Set(t.split("\n").map((x) => x.replace(/^[-*•\d.)\s]+/, "").replace(/\s+/g, " ").trim().slice(0, 200)).filter(Boolean))].slice(0, 6);
