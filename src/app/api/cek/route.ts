import { sql } from "drizzle-orm";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { db } from "@/db";
import { wajibCoach } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Waktu tiap bagian di sisi server, untuk "Cek kecepatan" di Pengaturan. Hanya angka dan alamat satu profil dan satu simpul untuk ikut diukur. */
export async function GET() {
  const waktu = async (f: () => Promise<unknown>) => { const t = Date.now(); await f(); return Date.now() - t; };
  const login = await waktu(wajibCoach);
  const sambung = await waktu(() => db.execute(sql`select 1`));
  let contoh: { profil?: string; simpul?: string } = {};
  const kueri = await waktu(async () => { [contoh] = await db.execute<{ profil: string; simpul: string }>(sql`select (select id from profiles where dihapus_at is null order by updated_at desc limit 1) as profil, (select id from matches order by updated_at desc limit 1) as simpul`); });
  let lokasi = "";
  try { lokasi = String((getCloudflareContext().cf as { colo?: string } | undefined)?.colo ?? ""); } catch { /* bukan di Workers */ }
  return Response.json({ login, sambung, kueri, lokasi, profil: contoh?.profil, simpul: contoh?.simpul }, { headers: { "cache-control": "no-store" } });
}
