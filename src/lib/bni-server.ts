import "server-only";
import { eq, isNull, and, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { CHAPTER_BAWAAN, REGION_BNI, cariChapter, labelChapter, namaChapter, type DaftarBni } from "./bni";

export async function daftarBni(): Promise<DaftarBni> {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "bni"));
  const v = (r?.nilai ?? {}) as Partial<DaftarBni>;
  return { chapter: r ? v.chapter ?? {} : { ...CHAPTER_BAWAAN }, region: [...new Set([...REGION_BNI, ...(v.region ?? [])])] };
}

export async function simpanDaftarBni(d: DaftarBni) {
  const nilai = { chapter: d.chapter, region: d.region.filter((x) => !REGION_BNI.includes(x)) };
  await db.insert(s.settings).values({ kunci: "bni", nilai }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai, updatedAt: new Date() } });
}

/** Chapter atau region baru yang diketik Coach ikut masuk daftar. Region chapter lama tidak ditimpa. */
export async function catatChapter(chapter: string, region: string) {
  const c = namaChapter(chapter);
  const r = region.trim().slice(0, 60);
  if (!c) return;
  const d = await daftarBni();
  let ubah = false;
  if (!cariChapter(d, c)) { d.chapter[c] = r; ubah = true; }
  else { const [nama, lama] = cariChapter(d, c)!; if (!lama && r) { d.chapter[nama] = r; ubah = true; } }
  if (r && !d.region.includes(r)) { d.region.push(r); ubah = true; }
  if (ubah) await simpanDaftarBni(d);
}

/**
 * Rapikan profil hasil impor ke format baru: semua dianggap member BNI, nama chapter tanpa awalan
 * "BNI" dan dengan ejaan resmi, region mengikuti chapter. Aman diulang.
 */
export async function rapikanDataImpor(): Promise<{ profil: number; chapter: number }> {
  const daftar = await daftarBni();
  const nama = Object.keys(daftar.chapter);
  const rows = await db.select().from(s.profiles).where(and(isNull(s.profiles.dihapusAt), sql`(${s.profiles.sumber} = 'impor' or ${s.profiles.idLama} is not null)`));
  let n = 0, c = 0;
  for (const p of rows) {
    const d = { ...(p.data ?? {}) } as Record<string, unknown>;
    const mentah = String(d.chapter ?? "").trim();
    let chapter = namaChapter(mentah);
    if (chapter) {
      // "Multiply Bandung" atau "multiply" menjadi "Multiply".
      const k = chapter.toLowerCase();
      const cocok = nama.find((x) => x.toLowerCase() === k) ?? nama.filter((x) => new RegExp(`(^|[^a-z])${x.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(k)).sort((a, b) => b.length - a.length)[0];
      if (cocok) chapter = cocok;
    }
    const region = chapter ? cariChapter(daftar, chapter)?.[1] ?? String(d.region ?? "") : "";
    const baru = { ...d, bni: true, ...(chapter ? { chapter } : {}), ...(region ? { region } : {}) };
    if (JSON.stringify(baru) === JSON.stringify(d)) continue;
    await db.update(s.profiles).set({ data: baru, updatedAt: new Date() }).where(eq(s.profiles.id, p.id));
    n++;
    if (chapter) {
      c++;
      await catatChapter(chapter, region);
      await db.update(s.sessions121).set({ chapter: labelChapter(chapter, region) }).where(eq(s.sessions121.profileId, p.id));
    }
  }
  return { profil: n, chapter: c };
}
