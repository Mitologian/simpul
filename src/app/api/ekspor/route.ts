import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Cadangan semua data Simpul sebagai satu file JSON. Hanya Coach. */
export async function GET() {
  await wajibCoach();
  const [profil, sesi, referral, jadwal, simpul, klien, pembeli] = await Promise.all([
    db.select().from(s.profiles), db.select().from(s.sessions121), db.select().from(s.referrals),
    db.select().from(s.schedules), db.select().from(s.matches), db.select().from(s.clients), db.select().from(s.pembeli),
  ]);
  const tgl = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify({ diekspor: new Date().toISOString(), profil, sesi, referral, jadwal, simpul, klien, pembeli }, null, 1), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="simpul-cadangan-${tgl}.json"`, "cache-control": "no-store" },
  });
}
