import "server-only";
import { and, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { catatJejak } from "./jejak";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Kedua profil bisa punya simpul dengan orang yang sama. Yang belum berjalan dibuang supaya tidak tampil dua kali. */
async function buangKembar(tx: Tx, asal: string, tujuan: string) {
  const rows = await tx.select({ id: s.matches.id, aId: s.matches.aId, bId: s.matches.bId, status: s.matches.status }).from(s.matches)
    .where(or(inArray(s.matches.aId, [asal, tujuan]), inArray(s.matches.bId, [asal, tujuan])));
  const milik = (m: (typeof rows)[number]) => (m.aId === asal || m.bId === asal ? asal : tujuan);
  const lawan = (m: (typeof rows)[number]) => ([asal, tujuan].includes(m.aId) ? m.bId : m.aId);
  const diam = (m: (typeof rows)[number]) => m.status === "antrean" || m.status === "dilewati";
  const buang: string[] = [];
  for (const x of rows.filter((m) => milik(m) === asal)) {
    const y = rows.find((m) => milik(m) === tujuan && lawan(m) === lawan(x));
    if (!y) continue;
    if (diam(x)) buang.push(x.id); else if (diam(y)) buang.push(y.id);
  }
  // Simpul yang link lamanya pernah dikirim tetap disimpan.
  if (buang.length) await tx.delete(s.matches).where(and(inArray(s.matches.id, buang), sql`not exists (select 1 from links l where l.match_id = ${s.matches.id})`));
}

/** Pindahkan semua data `asal` ke `ke`, lalu sembunyikan `asal`. Isian `ke` diutamakan, bagian kosongnya diisi dari `asal`. */
export async function satukanProfil(asal: string, ke: string): Promise<boolean> {
  const dua = await db.select().from(s.profiles).where(and(inArray(s.profiles.id, [asal, ke]), isNull(s.profiles.dihapusAt)));
  const src = dua.find((p) => p.id === asal), tujuan = dua.find((p) => p.id === ke);
  if (!src || !tujuan) return false;
  await db.transaction(async (tx) => {
    for (const tb of [s.sessions121, s.schedules, s.referrals]) await tx.update(tb).set({ profileId: tujuan.id }).where(eq(tb.profileId, asal));
    await tx.update(s.links).set({ profileId: tujuan.id }).where(eq(s.links.profileId, asal));
    await tx.update(s.researchJobs).set({ profileId: tujuan.id }).where(eq(s.researchJobs.profileId, asal));
    await tx.update(s.peluang).set({ profileId: tujuan.id }).where(eq(s.peluang.profileId, asal));
    await tx.update(s.janji).set({ profileId: tujuan.id }).where(eq(s.janji.profileId, asal));
    await tx.update(s.jejak).set({ profileId: tujuan.id }).where(eq(s.jejak.profileId, asal));
    await tx.update(s.kenalan).set({ profileId: tujuan.id }).where(eq(s.kenalan.profileId, asal));
    await tx.update(s.simpulPembeli).set({ penyediaId: tujuan.id }).where(and(eq(s.simpulPembeli.penyediaId, asal), sql`not exists (select 1 from simpul_pembeli x where x.pembeli_id = ${s.simpulPembeli.pembeliId} and x.penyedia_id = ${tujuan.id})`));
    await catatJejak({ profileId: tujuan.id, jenis: "profil", judul: `Digabung dengan data ${src.nama}, ${src.bisnis}` }, tx);
    await tx.delete(s.bekal).where(eq(s.bekal.profileId, asal));
    const [cl] = await tx.select().from(s.clients).where(eq(s.clients.profileId, tujuan.id));
    if (cl) await tx.delete(s.clients).where(eq(s.clients.profileId, asal)); else await tx.update(s.clients).set({ profileId: tujuan.id }).where(eq(s.clients.profileId, asal));
    // Simpul antara kedua profil dibuang, sisanya dipindah.
    await tx.delete(s.matches).where(or(and(eq(s.matches.aId, asal), eq(s.matches.bId, tujuan.id)), and(eq(s.matches.aId, tujuan.id), eq(s.matches.bId, asal))));
    await buangKembar(tx, asal, tujuan.id);
    await tx.update(s.matches).set({ aId: tujuan.id }).where(eq(s.matches.aId, asal));
    await tx.update(s.matches).set({ bId: tujuan.id }).where(eq(s.matches.bId, asal));
    await tx.update(s.matches).set({ viaId: tujuan.id }).where(eq(s.matches.viaId, asal));
    // Kolom kosong di tujuan diisi dari profil asal.
    const isi: Record<string, unknown> = {};
    for (const k of ["industri", "subIndustri", "wa", "email", "kota", "produk", "pembeliIdeal", "b2", "wilayah", "nilaiTransaksi", "sedangMencari", "urgensi", "mitraSearah"] as const) if (!tujuan[k] && src[k]) isi[k] = src[k];
    const data: Record<string, unknown> = { ...src.data, ...tujuan.data };
    // Tanda "sudah dicek" ikut pemilik isian rutin dibeli yang dipakai.
    const pemilik = tujuan.data.butuh ? tujuan.data : src.data;
    if (pemilik.butuh_dicek) data.butuh_dicek = pemilik.butuh_dicek; else delete data.butuh_dicek;
    // Nomor asal impor dilepas dulu (unik), lalu dipindah supaya impor ulang tidak membuat profil ini lagi.
    await tx.update(s.profiles).set({ dihapusAt: new Date(), idLama: null, updatedAt: new Date() }).where(eq(s.profiles.id, asal));
    await tx.update(s.profiles).set({ ...isi, klien: tujuan.klien || src.klien, kenalCoach: tujuan.kenalCoach || src.kenalCoach, idLama: tujuan.idLama ?? src.idLama, kedalaman: Math.max(tujuan.kedalaman, src.kedalaman), data, updatedAt: new Date() }).where(eq(s.profiles.id, tujuan.id));
  });
  return true;
}
