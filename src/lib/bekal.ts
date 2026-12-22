import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bacaJSON, tanya } from "./ai";
import { promptBekal, rapikanBekal, tahapVCP, type IsiBekal } from "./bekal-dasar";
import { profilRingkas, sesiRingkas } from "./peluang-dasar";
import { bacaPanduan, bacaPengetahuan } from "./peluang";

/** Janji Coach dan hasil menggantung yang belum selesai, paling lama dulu. */
export async function janjiTerbuka(profileId?: string) {
  return db.select({ x: s.janji, p: s.profiles }).from(s.janji).innerJoin(s.profiles, eq(s.profiles.id, s.janji.profileId))
    .where(and(isNull(s.janji.selesaiAt), isNull(s.profiles.dihapusAt), profileId ? eq(s.janji.profileId, profileId) : undefined))
    .orderBy(s.janji.batas, s.janji.createdAt).limit(100);
}

export type Bekal = { isi: IsiBekal; dibuat: Date; basi: boolean };

/** Bekal tersimpan. Basi kalau profil atau sesi berubah sesudahnya, atau lebih dari 14 hari. */
export async function bacaBekal(profileId: string): Promise<Bekal | null> {
  const [[b], [p]] = await Promise.all([
    db.select().from(s.bekal).where(eq(s.bekal.profileId, profileId)),
    db.select({ u: s.profiles.updatedAt }).from(s.profiles).where(eq(s.profiles.id, profileId)),
  ]);
  if (!b) return null;
  const umur = Date.now() - b.createdAt.getTime();
  return { isi: b.isi as IsiBekal, dibuat: b.createdAt, basi: umur > 14 * 864e5 || (p ? p.u > b.createdAt : false) };
}

/** Susun bekal dengan AI lalu simpan. */
export async function buatBekal(profileId: string): Promise<{ ok: true; bekal: IsiBekal } | { ok: false; galat: string }> {
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, profileId));
  if (!p) return { ok: false, galat: "Profil tidak ditemukan" };
  const [sesi, peluang, janji, panduan, ilmu] = await Promise.all([
    db.select().from(s.sessions121).where(eq(s.sessions121.profileId, p.id)).orderBy(desc(s.sessions121.tanggal)).limit(3),
    db.select().from(s.peluang).where(and(eq(s.peluang.profileId, p.id), sql`${s.peluang.status} in ('baru', 'dikejar', 'ditawarkan')`)).limit(3),
    janjiTerbuka(p.id),
    bacaPanduan(), bacaPengetahuan(),
  ]);
  const tahap = tahapVCP(p.kedalaman, p.kenalCoach);
  const isi = [
    `Profil: ${JSON.stringify(profilRingkas(p))}`,
    `Tahap hubungan: ${tahap.label}. ${tahap.saran}`,
    `Catatan 121 sebelumnya:\n${sesi.map((x) => `- ${sesiRingkas(x)}`).join("\n") || "- belum ada"}`,
    `Peluang untuk Coach yang sedang dibuka:\n${peluang.map((x) => `- ${x.produk}: ${x.alasan}`).join("\n") || "- belum ada"}`,
    `Janji Coach yang belum ditepati:\n${janji.map(({ x }) => `- ${x.teks}`).join("\n") || "- tidak ada"}`,
  ].join("\n\n");
  try {
    const j = await tanya({ sistem: promptBekal({ panduan: panduan.teks, pengetahuan: ilmu.teks }), riwayat: [{ peran: "coach", isi: `${isi}\n\nBalas dengan JSON saja.` }], json: true });
    if (!j) return { ok: false, galat: "Asisten AI belum aktif." };
    const b = rapikanBekal(bacaJSON(j.teks));
    if (!b) return { ok: false, galat: "AI belum bisa menyusun bekal. Coba lagi." };
    await db.insert(s.bekal).values({ profileId: p.id, isi: b }).onConflictDoUpdate({ target: s.bekal.profileId, set: { isi: b, createdAt: new Date() } });
    return { ok: true, bekal: b };
  } catch (e) {
    console.error("bekal", e);
    return { ok: false, galat: "AI gagal menjawab. Coba lagi nanti." };
  }
}

/** Dipanggil laporan pagi: siapkan bekal untuk 121 hari ini yang belum punya bekal segar. */
export async function siapkanBekalHariIni(profileIds: string[]) {
  let dibuat = 0;
  for (const id of profileIds.slice(0, 4)) {
    const b = await bacaBekal(id);
    if (b && !b.basi) continue;
    if ((await buatBekal(id)).ok) dibuat++;
  }
  return dibuat;
}
