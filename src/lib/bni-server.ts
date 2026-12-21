import "server-only";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { CHAPTER_BAWAAN, REGION_BNI, cariChapter, namaChapter, type DaftarBni } from "./bni";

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
