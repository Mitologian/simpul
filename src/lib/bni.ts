/** Chapter dan region BNI. Fungsi murni, dipakai server dan browser. */

export const REGION_BNI = ["Jakarta Barat", "Jakarta Utara", "Jakarta Selatan", "Tangerang Selatan", "Bandung", "Surabaya", "Semarang", "Bali"];

const dari = (region: string, chapters: string[]) => Object.fromEntries(chapters.map((c) => [c, region]));

/** Daftar awal chapter per region (21 Des 2026). Dipakai sampai Coach menyimpan daftarnya sendiri di Pengaturan. */
export const CHAPTER_BAWAAN: Record<string, string> = {
  ...dari("Jakarta Barat", ["Grow", "Amplify", "Star", "Ignite", "Dynasty", "Ventura"]),
  ...dari("Jakarta Utara", ["Altitude", "Dignify", "Firefly", "Magnitude", "Magnify", "Unity", "Sovereign", "Supreme", "Prestige"]),
  ...dari("Jakarta Selatan", ["Pioneer"]),
  ...dari("Tangerang Selatan", ["Vision", "Champion", "Passion", "Titans", "Achievers"]),
  ...dari("Bandung", ["Rise", "Multiply", "Nusantara", "Ganesha", "Northstar", "Mahardika", "Garuda"]),
  ...dari("Surabaya", ["Glorify", "Synergy"]),
  ...dari("Bali", ["Balionaire"]),
  ...dari("Semarang", ["Heritage", "Lighthouse"]),
};

/** Peta chapter ke region. Diisi Coach di Pengaturan; bawaan kosong. */
export type DaftarBni = { chapter: Record<string, string>; region: string[] };

/** "BNI Multiply" atau "multiply" menjadi "Multiply". */
export const namaChapter = (t: string) => t.replace(/^\s*bni\s+/i, "").replace(/\s+/g, " ").trim().slice(0, 60);

/** Tampilan: "BNI Multiply · Jakarta Barat" (region boleh kosong). */
export function labelChapter(chapter?: unknown, region?: unknown) {
  const c = namaChapter(String(chapter ?? ""));
  if (!c) return "";
  const r = String(region ?? "").trim();
  return `BNI ${c}${r ? ` · ${r}` : ""}`;
}

/** Cari chapter tanpa peduli huruf besar kecil. */
export function cariChapter(d: DaftarBni, t: string): [string, string] | null {
  const k = namaChapter(t).toLowerCase();
  const e = Object.entries(d.chapter).find(([c]) => c.toLowerCase() === k);
  return e ?? null;
}

/** Teks Pengaturan "Grow = Jakarta Barat" per baris menjadi peta. */
export function bacaTeksChapter(t: string): Record<string, string> {
  const o: Record<string, string> = {};
  for (const baris of t.split(/\r?\n/)) {
    const [c, r = ""] = baris.split(/=|:|\t|,/).map((x) => x.trim());
    const n = namaChapter(c ?? "");
    if (n) o[n] = r.slice(0, 60);
  }
  return o;
}
