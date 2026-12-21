import "server-only";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";

export type KonfigGcal = { url: string; token: string };
export type HasilTes = { ok: boolean; kalender?: string; alasan?: string; waktu: string };

export async function bacaKonfigGcal(): Promise<KonfigGcal | null> {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "gcal_skrip"));
  const v = (r?.nilai ?? {}) as Partial<KonfigGcal>;
  return v.url && v.token && /^https:\/\/script\.google\.com\//.test(v.url) ? { url: v.url, token: v.token } : null;
}

async function panggil(k: KonfigGcal, isi: Record<string, unknown>) {
  const r = await fetch(k.url, { method: "POST", body: JSON.stringify({ ...isi, token: k.token }), headers: { "content-type": "text/plain;charset=utf-8" }, redirect: "follow", signal: AbortSignal.timeout(15000) });
  return (await r.json()) as { ok: boolean; eventId?: string; error?: string };
}

/** Uji sambungan ke skrip Google. Selalu mengembalikan hasil dengan alasan yang bisa dibaca Coach. */
export async function tesGcal(k: KonfigGcal): Promise<HasilTes> {
  const waktu = new Date().toISOString();
  try {
    const r = await fetch(`${k.url}?token=${encodeURIComponent(k.token)}`, { redirect: "follow", signal: AbortSignal.timeout(15000) });
    const t = await r.text();
    let j: { ok?: boolean; kalender?: string; error?: string } | null = null;
    try { j = JSON.parse(t); } catch { j = null; }
    if (j?.ok) return { ok: true, kalender: String(j.kalender ?? ""), waktu };
    if (j?.error === "token") return { ok: false, alasan: "Kata sandi tidak cocok dengan yang ada di skrip.", waktu };
    if (!j) return { ok: false, alasan: "Google tidak mengembalikan jawaban skrip. Biasanya karena Who has access belum Anyone, atau alamat bukan yang berakhiran /exec. Deploy ulang sebagai New deployment.", waktu };
    return { ok: false, alasan: `Skrip menjawab galat: ${String(j.error ?? "tidak dikenal")}`, waktu };
  } catch (e) {
    return { ok: false, alasan: `Tidak bisa menghubungi skrip (${e instanceof Error ? e.message : "galat"}).`, waktu };
  }
}

export async function bacaHasilTes(): Promise<HasilTes | null> {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "gcal_tes"));
  return (r?.nilai as HasilTes | undefined) ?? null;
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
