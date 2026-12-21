import { and, eq, gte, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { umpanIcs } from "@/lib/kalender";

/** Umpan ICS jadwal 121. Dilindungi token acak dari Pengaturan, dipakai untuk langganan Google Calendar. */
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "kalender_token"));
  if (!r || typeof r.nilai !== "string" || r.nilai.length < 20 || r.nilai !== token) return new Response("Tidak ditemukan", { status: 404 });
  const rows = await db
    .select({ j: s.schedules, p: s.profiles })
    .from(s.schedules)
    .innerJoin(s.profiles, eq(s.profiles.id, s.schedules.profileId))
    .where(and(isNull(s.schedules.batalAt), gte(s.schedules.mulai, new Date(Date.now() - 30 * 864e5))));
  const ics = umpanIcs(rows.map(({ j, p }) => ({ id: j.id, nama: p.nama, mulai: j.mulai, tempat: j.tempat, agenda: j.agenda })));
  return new Response(ics, { headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "private, max-age=300" } });
}
