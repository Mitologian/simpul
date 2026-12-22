import "server-only";
import { asc, desc, eq, or } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { susunRiwayat } from "./riwayat-dasar";

type Baris = typeof s.jejak.$inferInsert;
type Tx = Pick<typeof db, "insert">;

/** Catat aksi ke riwayat. Dipanggil dari setiap aksi yang tidak punya tabel sendiri. */
export async function catatJejak(baris: Baris | Baris[], tx: Tx = db) {
  const b = (Array.isArray(baris) ? baris : [baris]).map((x) => ({ ...x, judul: x.judul.slice(0, 300), teks: x.teks?.trim().slice(0, 2000) || null }));
  if (b.length) await tx.insert(s.jejak).values(b);
}

/** Aksi perkenalan antar network masuk ke riwayat kedua pihak, masing-masing menyebut lawannya. */
export async function jejakSimpul(id: string, judul: (lain: string, sisi: "a" | "b") => string, teks?: string | null) {
  const [m] = await db.select().from(s.matches).where(eq(s.matches.id, id));
  if (!m) return;
  const orang = await db.select({ id: s.profiles.id, nama: s.profiles.nama, bisnis: s.profiles.bisnis }).from(s.profiles).where(or(eq(s.profiles.id, m.aId), eq(s.profiles.id, m.bId)));
  const n = (pid: string) => { const p = orang.find((x) => x.id === pid); return p ? `${p.nama}, ${p.bisnis}` : "-"; };
  await catatJejak([
    { profileId: m.aId, jenis: "simpul", judul: judul(n(m.bId), "a"), teks, refId: id },
    { profileId: m.bId, jenis: "simpul", judul: judul(n(m.aId), "b"), teks, refId: id },
  ]);
}

export async function jejakSimpulPembeli(id: string, judul: string, teks?: string | null) {
  const [r] = await db.select({ m: s.simpulPembeli, b: s.pembeli, p: s.profiles }).from(s.simpulPembeli)
    .innerJoin(s.pembeli, eq(s.pembeli.id, s.simpulPembeli.pembeliId)).innerJoin(s.profiles, eq(s.profiles.id, s.simpulPembeli.penyediaId)).where(eq(s.simpulPembeli.id, id));
  if (!r) return;
  await catatJejak([
    { profileId: r.p.id, jenis: "simpul", judul: `${judul} ${r.b.nama}, ${r.b.perusahaan}`, teks, refId: id },
    { pembeliId: r.b.id, jenis: "simpul", judul: `${judul} ${r.p.nama}, ${r.p.bisnis}`, teks, refId: id },
  ]);
}

/** Semua yang pernah terjadi dengan satu orang, terbaru dulu. */
export async function riwayatProfil(p: typeof s.profiles.$inferSelect) {
  const id = p.id;
  const [sesi, jadwal, janji, referral, jejak, link, kenalan] = await Promise.all([
    db.select().from(s.sessions121).where(eq(s.sessions121.profileId, id)).orderBy(desc(s.sessions121.tanggal), desc(s.sessions121.createdAt)),
    db.select().from(s.schedules).where(eq(s.schedules.profileId, id)),
    db.select().from(s.janji).where(eq(s.janji.profileId, id)),
    db.select().from(s.referrals).where(eq(s.referrals.profileId, id)),
    db.select().from(s.jejak).where(eq(s.jejak.profileId, id)),
    db.select().from(s.links).where(eq(s.links.profileId, id)),
    db.select().from(s.kenalan).where(eq(s.kenalan.profileId, id)).orderBy(asc(s.kenalan.createdAt)),
  ]);
  return susunRiwayat({ profil: p, sesi, jadwal, janji, referral, jejak, link, kenalan });
}
