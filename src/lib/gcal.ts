import "server-only";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";

export type KonfigGcal = { url: string; token: string };

export async function bacaKonfigGcal(): Promise<KonfigGcal | null> {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "gcal_skrip"));
  const v = (r?.nilai ?? {}) as Partial<KonfigGcal>;
  return v.url && v.token && /^https:\/\/script\.google\.com\//.test(v.url) ? { url: v.url, token: v.token } : null;
}

async function panggil(k: KonfigGcal, isi: Record<string, unknown>) {
  const r = await fetch(k.url, { method: "POST", body: JSON.stringify({ ...isi, token: k.token }), headers: { "content-type": "text/plain;charset=utf-8" }, redirect: "follow", signal: AbortSignal.timeout(15000) });
  return (await r.json()) as { ok: boolean; eventId?: string; error?: string };
}

export async function tesGcal(k: KonfigGcal) {
  const r = await fetch(`${k.url}?token=${encodeURIComponent(k.token)}`, { redirect: "follow", signal: AbortSignal.timeout(15000) });
  return (await r.json()) as { ok: boolean; kalender?: string; error?: string };
}

/**
 * Samakan satu jadwal dengan Google Calendar: buat atau ubah, atau hapus kalau dibatalkan.
 * Tidak pernah melempar galat: kegagalan Calendar tidak boleh menggagalkan penyimpanan jadwal.
 */
export async function sinkronJadwal(id: string): Promise<"ok" | "mati" | "gagal"> {
  try {
    const k = await bacaKonfigGcal();
    if (!k) return "mati";
    const [x] = await db.select({ j: s.schedules, p: s.profiles }).from(s.schedules).innerJoin(s.profiles, eq(s.profiles.id, s.schedules.profileId)).where(eq(s.schedules.id, id));
    if (!x) return "gagal";
    const hapus = Boolean(x.j.batalAt);
    const r = await panggil(k, { eventId: x.j.gcalEventId ?? "", nama: x.p.nama, mulai: x.j.mulai.toISOString(), menit: 60, tempat: x.j.tempat ?? "", agenda: x.j.agenda ?? "", hapus });
    if (!r.ok) return "gagal";
    await db.update(s.schedules).set({ gcalEventId: hapus ? null : r.eventId ?? null }).where(eq(s.schedules.id, id));
    return "ok";
  } catch (e) {
    console.error("gcal", e);
    return "gagal";
  }
}
