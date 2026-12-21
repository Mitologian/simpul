import "server-only";
import { rapikanDataImpor } from "./bni-server";
import { sql as q } from "drizzle-orm";
import type { db as dbApp } from "@/db";
import * as s from "@/db/schema";
import { petakanProfil, petakanSesi, petakanReferral, petakanJadwal, type Data121 } from "./impor121";

export type Db = typeof dbApp;
export type HasilImpor = { profil: number; sesi: number; referral: number; jadwal: number };

/** Ambil data dari Apps Script tracker lama (hanya membaca). */
export async function ambilTrackerLama(url: string, token: string): Promise<Data121> {
  if (!/^https:\/\/script\.google\.com\//.test(url)) throw new Error("Alamat harus diawali https://script.google.com/");
  const r = await fetch(`${url}${url.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`, { redirect: "follow" });
  let j: Data121 & { ok?: boolean; error?: string };
  try { j = await r.json(); } catch { throw new Error("Jawaban bukan data. Pastikan alamat /exec benar dan akses web app 'Anyone'."); }
  if (!j.ok) throw new Error("Tracker lama menolak: " + (j.error ?? "token salah?"));
  return j;
}

/** Masukkan data ke database Simpul. Aman diulang (upsert per id lama). */
export async function imporKeDb(db: Db, data: Data121): Promise<HasilImpor> {
  const id = new Map<string, string>();
  for (const p of petakanProfil(data)) {
    const [r] = await db.insert(s.profiles).values({ ...p, kenalCoach: true, sumber: "impor" })
      .onConflictDoUpdate({ target: s.profiles.idLama, set: { nama: p.nama, bisnis: p.bisnis, industri: p.industri, subIndustri: p.subIndustri, wa: p.wa, produk: p.produk, mitraSearah: p.mitraSearah, kedalaman: p.kedalaman, data: q`profiles.data || ${JSON.stringify(p.data)}::jsonb`, updatedAt: new Date() } })
      .returning({ id: s.profiles.id });
    id.set(p.idLama, r.id);
  }
  const h: HasilImpor = { profil: id.size, sesi: 0, referral: 0, jadwal: 0 };
  for (const x of petakanSesi(data)) {
    const profileId = id.get(x.pid); if (!profileId) continue;
    const v = { profileId, tanggal: x.tanggal, chapter: x.chapter, klasifikasi: x.klasifikasi, kedalaman: x.kedalaman, catatan: x.catatan, nextStep: x.nextStep, sumber: "impor", idLama: x.idLama };
    await db.insert(s.sessions121).values(v).onConflictDoUpdate({ target: s.sessions121.idLama, set: { ...v, updatedAt: new Date() } });
    h.sesi++;
  }
  for (const x of petakanReferral(data)) {
    const profileId = id.get(x.pid); if (!profileId) continue;
    const v = { profileId, tanggal: x.tanggal, arah: x.arah, deskripsi: x.deskripsi, status: x.status, nilai: x.nilai, idLama: x.idLama };
    await db.insert(s.referrals).values(v).onConflictDoUpdate({ target: s.referrals.idLama, set: v });
    h.referral++;
  }
  for (const x of petakanJadwal(data)) {
    const profileId = id.get(x.pid); if (!profileId) continue;
    const v = { profileId, mulai: new Date(x.mulai), tempat: x.tempat, agenda: x.agenda, gcalEventId: x.gcalEventId, batalAt: x.batal ? new Date() : null, selesaiAt: x.selesai ? new Date() : null, idLama: x.idLama };
    await db.insert(s.schedules).values(v).onConflictDoUpdate({ target: s.schedules.idLama, set: v });
    h.jadwal++;
  }
  await rapikanDataImpor();
  return h;
}
