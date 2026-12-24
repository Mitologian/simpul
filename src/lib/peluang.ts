import "server-only";
import { PELUANG_AKTIF, USULAN_LAMA, type Kabar } from "./tahap-peluang";
import { hariIni } from "./format";
import { intiSesi, SUMBER_UPDATE } from "./sesi-dasar";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bacaJSON, tanya } from "./ai";
import { BRIEF_COACH } from "./brief-coach";
import { profilRingkas, promptPeluang, rapikanPeluang, susunPeluang, teksKeputusan } from "./peluang-dasar";
import { PANDUAN_PELUANG } from "./panduan-peluang";
import { PENGETAHUAN_BAWAAN } from "./pengetahuan-dasar";

async function teksSetting(kunci: string) {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, kunci));
  return typeof r?.nilai === "string" ? r.nilai.trim() : "";
}

export async function bacaBrief(): Promise<{ teks: string; bawaan: boolean }> {
  const t = await teksSetting("brief_coach");
  return t ? { teks: t, bawaan: false } : { teks: BRIEF_COACH, bawaan: true };
}

export async function bacaPanduan(): Promise<{ teks: string; bawaan: boolean }> {
  const t = await teksSetting("panduan_peluang");
  return t ? { teks: t, bawaan: false } : { teks: PANDUAN_PELUANG, bawaan: true };
}

/** Intisari buku dan pengetahuan bisnis dari Coach. Dibatasi supaya hemat token. */
export const MAKS_PENGETAHUAN = 15000;
export async function bacaPengetahuan(): Promise<{ teks: string; bawaan: boolean }> {
  const t = (await teksSetting("pengetahuan_bisnis")).slice(0, MAKS_PENGETAHUAN);
  return t ? { teks: t, bawaan: false } : { teks: PENGETAHUAN_BAWAAN, bawaan: true };
}

/** Sesi 121 terakhir tiap profil, untuk dibaca AI bersama profilnya. */
async function sesiTerakhir(ids: string[]) {
  if (!ids.length) return new Map<string, typeof s.sessions121.$inferSelect>();
  const rows = await db.selectDistinctOn([s.sessions121.profileId]).from(s.sessions121)
    .where(sql`${s.sessions121.profileId} in ${ids}`).orderBy(s.sessions121.profileId, desc(s.sessions121.tanggal), desc(s.sessions121.createdAt));
  return new Map(rows.map((r) => [r.profileId, r]));
}

async function keputusanTerbaru(n = 20) {
  const rows = await db.select({ x: s.peluang, p: s.profiles }).from(s.peluang).innerJoin(s.profiles, eq(s.profiles.id, s.peluang.profileId))
    .where(sql`${s.peluang.status} in ('dikejar', 'ditawarkan', 'berhasil', 'gagal', 'dilewati') and ${s.peluang.catatan} is distinct from ${USULAN_LAMA}`).orderBy(desc(s.peluang.updatedAt)).limit(n);
  return teksKeputusan(rows.map(({ x, p }) => ({ status: x.status, catatan: x.catatan, penjelasan: x.penjelasan, produk: x.produk, jenis: x.jenis, nama: p.nama, bisnis: p.bisnis, industri: p.industri })));
}

/**
 * Nilai profil yang belum pernah dinilai atau berubah sejak dinilai, per kelompok 12.
 * Usulan yang belum diputuskan ikut diperbarui; yang tidak muncul lagi masuk arsip. Keputusan Coach tidak disentuh.
 */
export async function cariPeluang(batas = 36): Promise<{ dinilai: number; baru: number; ditarik: number; galat?: string }> {
  const [brief, panduan, pengetahuan, keputusan] = await Promise.all([bacaBrief(), bacaPanduan(), bacaPengetahuan(), keputusanTerbaru()]);
  const sistem = promptPeluang(brief.teks, { panduan: panduan.teks, pengetahuan: pengetahuan.teks, keputusan });
  const calon = await db.select().from(s.profiles)
    .where(and(isNull(s.profiles.dihapusAt), or(isNull(s.profiles.peluangCekAt), sql`${s.profiles.updatedAt} > ${s.profiles.peluangCekAt}`)))
    .orderBy(desc(s.profiles.updatedAt)).limit(Math.min(120, Math.max(1, batas)));
  let baru = 0, dinilai = 0, ditarik = 0;
  for (let k = 0; k < calon.length; k += 12) {
    const grup = calon.slice(k, k + 12);
    const sesi = await sesiTerakhir(grup.map((p) => p.id));
    const daftar = grup.map((p, i) => `${i}. ${JSON.stringify(profilRingkas(p, sesi.get(p.id) ?? null))}`).join("\n");
    let j;
    try {
      j = await tanya({ sistem, riwayat: [{ peran: "coach", isi: `Profil:\n${daftar}\n\nBalas dengan JSON saja.` }], json: true });
    } catch (e) {
      console.error("peluang", e);
      return { dinilai, baru, ditarik, galat: "AI gagal menjawab. Coba lagi nanti." };
    }
    if (!j) return { dinilai, baru, ditarik, galat: "Asisten AI belum aktif." };
    const isi = bacaJSON<{ peluang?: unknown }>(j.teks);
    // Jawaban yang tidak terbaca bukan berarti tidak ada peluang, jadi usulan lama jangan ditarik.
    if (!Array.isArray(isi?.peluang)) return { dinilai, baru, ditarik, galat: "Jawaban AI tidak terbaca. Coba lagi nanti." };
    const hasil = rapikanPeluang(isi, grup.length);
    const ada = await db.select().from(s.peluang).where(sql`${s.peluang.profileId} in ${grup.map((p) => p.id)}`);
    for (const [i, p] of grup.entries()) {
      const r = susunPeluang(ada.filter((x) => x.profileId === p.id), hasil.filter((h) => h.i === i));
      const nilai = (h: (typeof hasil)[number]) => ({ jenis: h.jenis, produk: h.produk, alasan: h.alasan, langkah: h.langkah || null, skor: h.skor });
      // Coach bisa saja memutuskan selagi AI bekerja, jadi statusnya diperiksa lagi saat menyimpan.
      const belumDiputuskan = or(eq(s.peluang.status, "baru"), and(eq(s.peluang.status, "dilewati"), eq(s.peluang.catatan, USULAN_LAMA)));
      for (const { id, h } of r.ubah) await db.update(s.peluang).set({ ...nilai(h), status: "baru", catatan: null }).where(and(eq(s.peluang.id, id), belumDiputuskan));
      if (r.tarik.length) ditarik += (await db.update(s.peluang).set({ status: "dilewati", catatan: USULAN_LAMA, updatedAt: new Date() }).where(and(inArray(s.peluang.id, r.tarik), eq(s.peluang.status, "baru"))).returning({ id: s.peluang.id })).length;
      if (r.tambah.length) await db.insert(s.peluang).values(r.tambah.map((h) => ({ profileId: p.id, ...nilai(h) })));
      baru += r.tambah.length;
    }
    // Tanpa mengubah updated_at, supaya tidak dinilai ulang terus.
    await db.update(s.profiles).set({ peluangCekAt: sql`greatest(now(), ${s.profiles.updatedAt})` }).where(sql`${s.profiles.id} in ${grup.map((p) => p.id)}`);
    dinilai += grup.length;
  }
  return { dinilai, baru, ditarik };
}

export async function daftarPeluang(status: string[] = PELUANG_AKTIF, limit = 200) {
  return db.select({ x: s.peluang, p: s.profiles }).from(s.peluang)
    .innerJoin(s.profiles, eq(s.profiles.id, s.peluang.profileId))
    .where(and(isNull(s.profiles.dihapusAt), sql`${s.peluang.status} in ${status}`))
    .orderBy(sql`case when ${s.peluang.status} in ('dikejar', 'ditawarkan') then 0 else 1 end`, desc(s.peluang.skor), asc(s.peluang.createdAt)).limit(limit);
}

export async function sisaBelumDinilai() {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(s.profiles).where(and(isNull(s.profiles.dihapusAt), or(isNull(s.profiles.peluangCekAt), sql`${s.profiles.updatedAt} > ${s.profiles.peluangCekAt}`)));
  return r?.n ?? 0;
}

/** Kabar tiap peluang yang ditawarkan: jadwal dan catatan 121 sejak ditawarkan. Sumbernya hanya satu, modul 121. */
export async function kabarPeluang(xs: (typeof s.peluang.$inferSelect)[]) {
  const hasil = new Map<string, Kabar>();
  if (!xs.length) return hasil;
  const ids = [...new Set(xs.map((x) => x.profileId))];
  const [jadwal, sesi] = await Promise.all([
    db.select().from(s.schedules).where(and(isNull(s.schedules.batalAt), sql`${s.schedules.profileId} in ${ids}`)).orderBy(asc(s.schedules.mulai)),
    db.select().from(s.sessions121).where(sql`${s.sessions121.profileId} in ${ids}`).orderBy(desc(s.sessions121.tanggal), desc(s.sessions121.createdAt)),
  ]);
  const kini = new Date();
  for (const x of xs) {
    const j = jadwal.filter((r) => r.profileId === x.profileId);
    const c = sesi.filter((r) => r.profileId === x.profileId);
    const batas = new Date(Math.max(x.updatedAt.getTime(), kini.getTime() - 14 * 864e5));
    const lewat = j.filter((r) => r.mulai < kini && r.mulai >= batas).at(-1);
    const dicatat = lewat && c.some((r) => r.sumber !== SUMBER_UPDATE && r.tanggal >= hariIni(lewat.mulai));
    const akhir = c.find((r) => r.createdAt >= x.updatedAt);
    const k = (akhir?.catatan ?? {}) as Record<string, string>;
    hasil.set(x.id, {
      jadwal: j.find((r) => r.mulai >= kini)?.mulai,
      terlewat: lewat && !dicatat ? lewat.mulai : undefined,
      sesi: akhir ? { tanggal: akhir.tanggal, inti: intiSesi(k).slice(0, 140) } : undefined,
    });
  }
  return hasil;
}
