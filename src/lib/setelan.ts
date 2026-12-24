import "server-only";
import { cache } from "react";
import { db, schema as s } from "@/db";

/**
 * Semua setelan dalam satu kueri per permintaan. Tabelnya kecil (belasan baris), sedangkan satu halaman
 * bisa memakai lima sampai sembilan setelan, jadi jangan membacanya satu per satu.
 * Di server action `cache` tidak menyimpan apa pun, jadi nilai yang baru disimpan langsung terbaca.
 */
const semuaSetelan = cache(async () => new Map((await db.select({ k: s.settings.kunci, v: s.settings.nilai }).from(s.settings)).map((r) => [r.k, r.v])));

export const bacaSetelan = async (kunci: string): Promise<unknown> => (await semuaSetelan()).get(kunci);
