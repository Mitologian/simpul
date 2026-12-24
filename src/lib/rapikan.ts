import "server-only";
import { desc, eq, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { butuhRagu, cariGanda } from "./rapikan-dasar";

export const KUNCI_BUKAN_GANDA = "bukan_ganda";
export async function bacaBukanGanda(): Promise<string[]> {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, KUNCI_BUKAN_GANDA));
  return Array.isArray(r?.nilai) ? (r.nilai as string[]) : [];
}

/** Semua yang perlu dirapikan di Network. */
export async function bacaRapikan() {
  const [profil, bukan] = await Promise.all([db.select().from(s.profiles).where(isNull(s.profiles.dihapusAt)).orderBy(desc(s.profiles.createdAt)), bacaBukanGanda()]);
  const isiButuh = profil.filter((p) => Array.isArray(p.data?.butuh) && p.data.butuh.length > 0);
  const ragu = isiButuh.map((p) => ({ p, ragu: butuhRagu(p) })).filter((x) => x.ragu.length)
    .sort((x, y) => Number(y.ragu.some((r) => r.saran)) - Number(x.ragu.some((r) => r.saran)));
  const idRagu = new Set(ragu.map((x) => x.p.id));
  return { ganda: cariGanda(profil, bukan), ragu, lain: isiButuh.filter((p) => !idRagu.has(p.id)) };
}
