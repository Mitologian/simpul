import { sql } from "drizzle-orm";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { db } from "@/db";
import { wajibCoach } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Waktu tiap bagian di sisi server, untuk "Cek kecepatan" di Pengaturan. Hanya angka, tanpa data. */
export async function GET() {
  const waktu = async (f: () => Promise<unknown>) => { const t = Date.now(); await f(); return Date.now() - t; };
  const login = await waktu(wajibCoach);
  const sambung = await waktu(() => db.execute(sql`select 1`));
  const kueri = await waktu(() => db.execute(sql`select count(*) from profiles`));
  let lokasi = "";
  try { lokasi = String((getCloudflareContext().cf as { colo?: string } | undefined)?.colo ?? ""); } catch { /* bukan di Workers */ }
  return Response.json({ login, sambung, kueri, lokasi }, { headers: { "cache-control": "no-store" } });
}
