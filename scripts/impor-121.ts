/**
 * Impor data 121 Notebook ke database Simpul. Aman dijalankan ulang (upsert per id lama).
 * Sumber: file JSON hasil Apps Script lama (doGet), atau langsung dari URL web app-nya.
 *
 *   npm run impor:121 -- data.json
 *   IMPOR_URL="https://script.google.com/macros/s/.../exec" IMPOR_TOKEN=... npm run impor:121
 *
 * Repo 121 tracker lama tidak diubah. Script ini hanya membaca.
 */
import { readFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql as q } from "drizzle-orm";
import postgres from "postgres";
import * as s from "../src/db/schema";
import { petakanProfil, petakanSesi, petakanReferral, petakanJadwal, type Data121 } from "../src/lib/impor121";

async function ambil(): Promise<Data121> {
  const file = process.argv[2];
  if (file) return JSON.parse(readFileSync(file, "utf8"));
  const url = process.env.IMPOR_URL, token = process.env.IMPOR_TOKEN;
  if (!url || !token) throw new Error("Beri path file JSON, atau isi IMPOR_URL dan IMPOR_TOKEN.");
  const r = await fetch(`${url}?token=${encodeURIComponent(token)}`);
  const j = await r.json();
  if (!j.ok) throw new Error("Apps Script menolak: " + j.error);
  return j;
}

async function main() {
  const data = await ambil();
  const conn = postgres(process.env.DATABASE_URL!, { prepare: false, max_pipeline: 1 });
  const db = drizzle(conn);
  const id = new Map<string, string>();
  for (const p of petakanProfil(data)) {
    const [r] = await db.insert(s.profiles).values({ ...p, kenalCoach: true, sumber: "impor" })
      .onConflictDoUpdate({ target: s.profiles.idLama, set: { nama: p.nama, bisnis: p.bisnis, industri: p.industri, subIndustri: p.subIndustri, wa: p.wa, produk: p.produk, mitraSearah: p.mitraSearah, kedalaman: p.kedalaman, data: q`profiles.data || ${JSON.stringify(p.data)}::jsonb`, updatedAt: new Date() } })
      .returning({ id: s.profiles.id });
    id.set(p.idLama, r.id);
  }
  let n = 0;
  for (const x of petakanSesi(data)) {
    const profileId = id.get(x.pid); if (!profileId) continue;
    const v = { profileId, tanggal: x.tanggal, chapter: x.chapter, klasifikasi: x.klasifikasi, kedalaman: x.kedalaman, catatan: x.catatan, nextStep: x.nextStep, sumber: "impor", idLama: x.idLama };
    await db.insert(s.sessions121).values(v).onConflictDoUpdate({ target: s.sessions121.idLama, set: { ...v, updatedAt: new Date() } });
    n++;
  }
  for (const x of petakanReferral(data)) {
    const profileId = id.get(x.pid); if (!profileId) continue;
    const v = { profileId, tanggal: x.tanggal, arah: x.arah, deskripsi: x.deskripsi, status: x.status, nilai: x.nilai, idLama: x.idLama };
    await db.insert(s.referrals).values(v).onConflictDoUpdate({ target: s.referrals.idLama, set: v });
  }
  for (const x of petakanJadwal(data)) {
    const profileId = id.get(x.pid); if (!profileId) continue;
    const v = { profileId, mulai: new Date(x.mulai), tempat: x.tempat, agenda: x.agenda, gcalEventId: x.gcalEventId, batalAt: x.batal ? new Date() : null, selesaiAt: x.selesai ? new Date() : null, idLama: x.idLama };
    await db.insert(s.schedules).values(v).onConflictDoUpdate({ target: s.schedules.idLama, set: v });
  }
  console.log(`Impor selesai: ${id.size} profil, ${n} sesi.`);
  await conn.end();
}
main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
