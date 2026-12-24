import "server-only";
import { cache } from "react";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { batasLencana, type Dilihat, type JumlahBaru } from "./dilihat-dasar";

export const KUNCI_DILIHAT = "simpul_dilihat";

export const bacaDilihat = cache(async (): Promise<Dilihat> => {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, KUNCI_DILIHAT));
  return (r?.nilai as Dilihat) ?? {};
});

/** Usulan yang masih menunggu keputusan dan belum pernah dilihat, per tab. */
export const jumlahBaru = cache(async (): Promise<JumlahBaru> => {
  const d = await bacaDilihat(), kini = new Date();
  const n = sql<number>`count(*)::int`;
  // Tiga hitungan dalam satu kueri, karena dipakai di setiap halaman.
  const c = db.select({ n }).from(s.peluang).innerJoin(s.profiles, eq(s.profiles.id, s.peluang.profileId))
      .where(and(eq(s.peluang.status, "baru"), isNull(s.profiles.dihapusAt), gt(s.peluang.createdAt, batasLencana(d, "coach", kini))));
  const a = db.select({ n }).from(s.matches).where(and(eq(s.matches.status, "antrean"), gt(s.matches.createdAt, batasLencana(d, "network", kini))));
  const b = db.select({ n }).from(s.simpulPembeli).innerJoin(s.pembeli, eq(s.pembeli.id, s.simpulPembeli.pembeliId))
      .where(and(eq(s.simpulPembeli.status, "antrean"), isNull(s.pembeli.dihapusAt), gt(s.simpulPembeli.createdAt, batasLencana(d, "pembeli", kini))));
  const [r] = await db.execute<JumlahBaru>(sql`select ${c} as coach, ${a} as network, ${b} as pembeli`);
  return { coach: r?.coach ?? 0, network: r?.network ?? 0, pembeli: r?.pembeli ?? 0 };
});
