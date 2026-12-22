/** Catatan per pertemuan: 121 lanjutan dan obrolan di luar 121. Fungsi murni. */

/** Isian tiap pertemuan. Disimpan di sessions_121.catatan, tampil berurutan di riwayat. */
export const ISIAN_SESI = [
  ["dibahas", "Apa yang dibahas kali ini?", "Mis. rencana buka cabang, tim sales baru, masalah turnover"],
  ["kabar", "Ada kabar atau kebutuhan baru di bisnisnya?", "Mis. baru dapat klien besar, sedang cari vendor kemasan"],
  ["peluang", "Peluang apa yang muncul?", "Untuk Coach, untuk dia, atau orang yang bisa dikenalkan"],
] as const;

export const LABEL_SESI: Record<string, string> = {
  dibahas: "Yang dibahas", kabar: "Kabar atau kebutuhan baru", peluang: "Peluang yang muncul", selesai: "Langkah yang sudah selesai",
  masalah: "Masalah yang disebut", minat: "Tujuan atau minat", layak: "Layak dirujuk", bread: "Bread", cheese: "Cheese", meat: "Meat", trigger: "Kata pemicu",
  sphere: "Mitra searah", klien: "Contoh klien", good: "Referral bagus", bad: "Referral tidak cocok", notes: "Catatan",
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
