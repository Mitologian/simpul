import "server-only";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { penyediaCocok } from "./pembeli-dasar";

/** Jumlah usulan penyedia per pembeli, supaya antrean tidak banjir. */
const MAKS_PER_PEMBELI = 3;

/** Buat usulan simpul untuk satu atau semua pembeli. Pasangan yang sudah ada (apa pun statusnya) tidak dibuat lagi. */
export async function buatSimpulPembeli(pembeliId?: string): Promise<number> {
  const daftar = (await db.select().from(s.pembeli).where(isNull(s.pembeli.dihapusAt))).filter((b) => !pembeliId || b.id === pembeliId);
  if (!daftar.length) return 0;
  const network = await db.select({ id: s.profiles.id, nama: s.profiles.nama, bisnis: s.profiles.bisnis, industri: s.profiles.industri, subIndustri: s.profiles.subIndustri })
    .from(s.profiles).where(isNull(s.profiles.dihapusAt));
  const ada = await db.select({ b: s.simpulPembeli.pembeliId, p: s.simpulPembeli.penyediaId }).from(s.simpulPembeli);
  const sudah = new Set(ada.map((x) => `${x.b}|${x.p}`));
  let baru = 0;
  for (const b of daftar) {
    const bukaB = ada.filter((x) => x.b === b.id).length;
    const sisa = Math.max(0, MAKS_PER_PEMBELI - bukaB);
    if (!sisa) continue;
    for (const c of penyediaCocok(b.data, network, MAKS_PER_PEMBELI + bukaB).filter((x) => !sudah.has(`${b.id}|${x.p.id}`)).slice(0, sisa)) {
      await db.insert(s.simpulPembeli).values({ pembeliId: b.id, penyediaId: c.p.id, kebutuhan: c.kebutuhan, skor: Math.min(100, c.skor * 3), alasan: c.alasan }).onConflictDoNothing();
      baru++;
    }
  }
  return baru;
}

export type SimpulPembeli = {
  m: typeof s.simpulPembeli.$inferSelect;
  pembeli: typeof s.pembeli.$inferSelect;
  penyedia: { id: string; nama: string; bisnis: string; subIndustri: string | null; industri: string | null };
};

export async function daftarSimpulPembeli(status: string[]): Promise<SimpulPembeli[]> {
  const rows = await db.select().from(s.simpulPembeli).where(inArray(s.simpulPembeli.status, status)).orderBy(desc(s.simpulPembeli.skor), desc(s.simpulPembeli.createdAt)).limit(100);
  if (!rows.length) return [];
  const pem = await db.select().from(s.pembeli).where(and(inArray(s.pembeli.id, [...new Set(rows.map((r) => r.pembeliId))]), isNull(s.pembeli.dihapusAt)));
  const pen = await db.select({ id: s.profiles.id, nama: s.profiles.nama, bisnis: s.profiles.bisnis, subIndustri: s.profiles.subIndustri, industri: s.profiles.industri })
    .from(s.profiles).where(inArray(s.profiles.id, [...new Set(rows.map((r) => r.penyediaId))]));
  return rows.flatMap((m) => {
    const b = pem.find((x) => x.id === m.pembeliId), p = pen.find((x) => x.id === m.penyediaId);
    return b && p ? [{ m, pembeli: b, penyedia: p }] : [];
  });
}

export async function jumlahSimpulPembeliBaru(): Promise<number> {
  return (await db.select({ id: s.simpulPembeli.id }).from(s.simpulPembeli).where(eq(s.simpulPembeli.status, "antrean"))).length;
}
