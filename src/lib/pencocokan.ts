import "server-only";
import { and, eq, ilike, inArray, isNotNull, isNull, or } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { aiAktif, bacaJSON, tanya } from "./ai";
import { BOBOT_DASAR, FAKTOR, cariKandidat, pelajariBobot, type Bobot, type Kandidat, type Konteks } from "./cocok";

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
    if (r) peta.set(p.id, r.via);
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

/** Haluskan alasan dan peluang dengan AI (opsional, satu panggilan untuk semua). */
async function poles(k: Kandidat[], nama: Map<string, string>) {
  if (!aiAktif() || !k.length) return k;
  try {
    const j = await tanya({
      sistem: "Kamu membantu Coach Dedy Dahlan menulis alasan singkat kenapa dua bisnis cocok dikenalkan. Bahasa Indonesia, maksimal 25 kata per alasan, tanpa em dash, jangan menambah fakta baru. Balas JSON saja.",
      riwayat: [{ peran: "coach", isi: `Perhalus tiap alasan dan peluang. JSON: {"hasil": [{"i": 0, "alasan": "", "peluang": ""}]}\n\n${k.map((x, i) => `${i}. ${nama.get(x.aId)} × ${nama.get(x.bId)} (${x.jalur}). Alasan: ${x.alasan} Peluang: ${x.peluang}`).join("\n")}` }],
      json: true,
    });
    const o = bacaJSON<{ hasil?: { i: number; alasan?: string; peluang?: string }[] }>(j?.teks ?? "");
    for (const h of o?.hasil ?? []) {
      const x = k[h.i];
      if (!x) continue;
      if (h.alasan && h.alasan.length > 10) x.alasan = h.alasan.slice(0, 300);
      if (h.peluang && h.peluang.length > 5) x.peluang = h.peluang.slice(0, 200);
    }
  } catch (e) {
    console.error("poles", e);
  }
  return k;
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
  const kandidat = cariKandidat(profil.map((p) => ({ ...p, data: p.data as Record<string, unknown> })), k);
  if (!kandidat.length) return { baru: 0 };
  await poles(kandidat, new Map(profil.map((p) => [p.id, p.bisnis])));
  const fee = new Map((await db.select().from(s.clients)).map((c) => [c.profileId, c.feePersen]));
  await db.insert(s.matches).values(kandidat.map((x) => ({
    aId: x.aId, bId: x.bId, viaId: x.viaId, jalur: x.jalur, skor: x.skor, faktor: x.faktor, alasan: x.alasan, peluang: x.peluang,
    feePersen: fee.get(x.aId) ?? (profil.find((p) => p.id === x.aId)?.klien ? "10" : null),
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
