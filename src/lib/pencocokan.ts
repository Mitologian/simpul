import "server-only";
import { and, desc, eq, ilike, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { feeDariKomisi } from "./catat";
import { BOBOT_DASAR, FAKTOR, cariKandidat, pelajariBobot, type Bobot, type Konteks } from "./cocok";

export async function bacaBobot(): Promise<Bobot> {
  const rows = await db.select().from(s.scoreWeights);
  const b = { ...BOBOT_DASAR };
  for (const r of rows) if ((FAKTOR as readonly string[]).includes(r.faktor)) b[r.faktor as keyof Bobot] = Number(r.bobot);
  return b;
}

/** Siapa di jaringan yang mengenal tiap prospek, dari catatan "siapa dikenal" di sesi 121. */
async function petaKenalan(prospek: { id: string; bisnis: string }[]) {
  const peta = new Map<string, string>();
  for (const p of prospek) {
    if (p.bisnis.length < 4) continue;
    const [r] = await db.select({ via: s.sessions121.profileId }).from(s.sessions121).where(ilike(s.sessions121.siapaDikenal, `%${p.bisnis}%`)).limit(1);
    const [q] = r ? [r] : await db.select({ via: s.profiles.id }).from(s.profiles).where(and(isNull(s.profiles.dihapusAt), ilike(sql`${s.profiles.data}->>'siapaDikenal'`, `%${p.bisnis}%`))).limit(1);
    if (q) peta.set(p.id, q.via);
  }
  return peta;
}

/** Tingkat berhasil intro per penjual: deal / (deal + gagal), dengan prior 0.5. */
async function petaRiwayat() {
  const rows = await db.select({ a: s.matches.aId, st: s.matches.status }).from(s.matches).where(inArray(s.matches.status, ["deal", "gagal", "proposal"]));
  const n = new Map<string, { ok: number; total: number }>();
  for (const r of rows) {
    const x = n.get(r.a) ?? { ok: 0, total: 0 };
    x.total++;
    if (r.st !== "gagal") x.ok++;
    n.set(r.a, x);
  }
  return new Map([...n].map(([k, v]) => [k, (v.ok + 1) / (v.total + 2)]));
}

/** Jalankan pencocokan: kandidat baru masuk antrean Simpul untuk disetujui Coach. */
export async function jalankanPencocokan() {
  const profil = await db.select().from(s.profiles).where(isNull(s.profiles.dihapusAt));
  const pasangan = await db.select({ a: s.matches.aId, b: s.matches.bId }).from(s.matches);
  const k: Konteks = {
    bobot: await bacaBobot(),
    kenalan: await petaKenalan(profil.filter((p) => !p.kenalCoach)),
    riwayat: await petaRiwayat(),
    sudah: new Set(pasangan.map((m) => `${m.a}|${m.b}`)),
  };
  // Kalimat pemicu tiap orang (trigger words di catatan 121 terbaru yang mengisinya).
  const pemicu = await db.selectDistinctOn([s.sessions121.profileId], { id: s.sessions121.profileId, t: sql<string>`${s.sessions121.catatan}->>'trigger'` })
    .from(s.sessions121).where(sql`coalesce(${s.sessions121.catatan}->>'trigger', '') <> ''`).orderBy(s.sessions121.profileId, desc(s.sessions121.tanggal));
  const petaPemicu = new Map(pemicu.map((x) => [x.id, x.t]));
  const kandidat = cariKandidat(profil.map((p) => ({ ...p, data: { ...(p.data as Record<string, unknown>), trigger: String((p.data as Record<string, unknown>)?.triggerWords || petaPemicu.get(p.id) || "") } })), k);
  if (!kandidat.length) return { baru: 0 };
  // Alasan dan peluang ditulis dari aturan (tanpa AI) supaya kerja malam tidak memakai token.
  const fee = new Map((await db.select().from(s.clients)).map((c) => [c.profileId, c.feePersen]));
  const feeAwal = (id: string) => {
    const a = profil.find((p) => p.id === id);
    const k = feeDariKomisi((a?.data as Record<string, unknown> | undefined)?.komisi);
    if (fee.has(id)) return { feePersen: fee.get(id)!, feeRupiah: null };
    return k ?? { feePersen: a?.klien ? "10" : null, feeRupiah: null };
  };
  await db.insert(s.matches).values(kandidat.map((x) => ({
    aId: x.aId, bId: x.bId, viaId: x.viaId, jalur: x.jalur, skor: x.skor, faktor: x.faktor, alasan: x.alasan, peluang: x.peluang,
    ...feeAwal(x.aId),
  })));
  return { baru: kandidat.length };
}

/**
 * Perbarui bobot dari hasil intro. Berhasil = proposal atau deal. Gagal = gagal, atau ditolak
 * salah satu pihak. Dilewati Coach sebelum japri tidak dihitung (belum ada intro).
 */
export async function perbaruiBobot() {
  const rows = await db.select().from(s.matches).where(or(
    inArray(s.matches.status, ["proposal", "deal", "gagal"]),
    and(eq(s.matches.status, "dilewati"), isNotNull(s.matches.disetujuiAt)),
  ));
  const lama = await bacaBobot();
  const r = pelajariBobot(rows.map((m) => ({ faktor: m.faktor, berhasil: m.status === "proposal" || m.status === "deal" })), lama);
  if (r.berubah) {
    for (const f of FAKTOR) {
      await db.insert(s.scoreWeights).values({ faktor: f, bobot: String(r.bobot[f]) }).onConflictDoUpdate({ target: s.scoreWeights.faktor, set: { bobot: String(r.bobot[f]), updatedAt: new Date() } });
    }
  }
  return { ...r, data: rows.length };
}
