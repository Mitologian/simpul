import "server-only";
import { and, desc, eq, ilike, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { feeDariKomisi } from "./catat";
import { BOBOT_DASAR, FAKTOR, MIN_SKOR, cariKandidat, nilaiPasangan, pelajariBobot, type Bobot, type Konteks } from "./cocok";
import { aiAktif, bacaJSON, tanya } from "./ai";
import { bacaPengetahuan } from "./peluang";
import { profilRingkas } from "./peluang-dasar";
import { AWAL_DISARING, bacaTinjau, promptTinjau } from "./tinjau-dasar";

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

const MAKS_TINJAU = 12;

/**
 * Jalankan pencocokan:
 * 1. usulan lama yang belum diputuskan dinilai ulang dengan aturan sekarang,
 * 2. cari pasangan baru,
 * 3. AI memeriksa yang belum pernah diperiksa, satu panggilan per malam.
 * Yang tidak lolos ditutup dengan alasan "Disaring otomatis", bisa dimunculkan lagi oleh Coach.
 * Penyaringan ini terjadi sebelum siapa pun dihubungi, jadi tidak masuk riwayat profil.
 */
export async function jalankanPencocokan() {
  const profil = await db.select().from(s.profiles).where(isNull(s.profiles.dihapusAt));
  const ada = await db.select().from(s.matches);
  // Kalimat pemicu tiap orang (trigger words di catatan 121 terbaru yang mengisinya).
  const pemicu = await db.selectDistinctOn([s.sessions121.profileId], { id: s.sessions121.profileId, t: sql<string>`${s.sessions121.catatan}->>'trigger'` })
    .from(s.sessions121).where(sql`coalesce(${s.sessions121.catatan}->>'trigger', '') <> ''`).orderBy(s.sessions121.profileId, desc(s.sessions121.tanggal));
  const petaPemicu = new Map(pemicu.map((x) => [x.id, x.t]));
  const siap = profil.map((p) => ({ ...p, data: { ...(p.data as Record<string, unknown>), trigger: String((p.data as Record<string, unknown>)?.triggerWords || petaPemicu.get(p.id) || "") } }));
  const peta = new Map(siap.map((p) => [p.id, p]));
  const k: Konteks = { bobot: await bacaBobot(), kenalan: await petaKenalan(profil.filter((p) => !p.kenalCoach)), riwayat: await petaRiwayat(), sudah: new Set() };

  // 1. Usulan lama yang belum diputuskan Coach
  const tutup: string[] = [];
  for (const m of ada.filter((x) => x.status === "antrean" && !x.faktor.coach)) {
    const a = peta.get(m.aId), b = peta.get(m.bId);
    // Buktinya bisa lebih kuat dari arah sebaliknya (yang tadinya dianggap pembeli ternyata penyedia).
    const x = a && b ? [nilaiPasangan(a, b, peta, k), nilaiPasangan(b, a, peta, k)].sort((p, q) => (q?.skor ?? 0) - (p?.skor ?? 0))[0] : null;
    if (!x || x.skor < MIN_SKOR) { tutup.push(m.id); continue; }
    if (x.aId === m.aId && x.jalur === m.jalur && x.skor === m.skor && x.alasan === m.alasan) continue;
    // Bukti berubah, jadi AI perlu memeriksa lagi.
    const sama = x.aId === m.aId && x.jalur === m.jalur && x.alasan === m.alasan && Boolean(m.faktor.tinjau);
    const faktor: Record<string, number> = { ...x.faktor };
    if (sama) faktor.tinjau = 1;
    await db.update(s.matches).set({ aId: x.aId, bId: x.bId, jalur: x.jalur, skor: x.skor, faktor, alasan: x.alasan, viaId: x.viaId, ...(sama ? {} : { peluang: x.peluang }) })
      .where(and(eq(s.matches.id, m.id), eq(s.matches.status, "antrean")));
  }
  if (tutup.length) await db.update(s.matches).set({ status: "dilewati", alasanLewati: AWAL_DISARING + "belum ada bukti bisnis yang cukup, hanya kemiripan umum.", updatedAt: new Date() })
    .where(and(inArray(s.matches.id, tutup), eq(s.matches.status, "antrean")));

  // 2. Pasangan baru. Yang pernah disaring boleh dinilai lagi kalau profilnya berubah sesudah itu.
  const ulang = new Map<string, string>();
  for (const m of ada) {
    const kunci = `${m.aId}|${m.bId}`;
    const berubah = [m.aId, m.bId].some((id) => (peta.get(id)?.updatedAt ?? new Date(0)) > m.updatedAt);
    if (m.status === "dilewati" && m.alasanLewati?.startsWith(AWAL_DISARING) && berubah) ulang.set(kunci, m.id);
    else k.sudah.add(kunci);
  }
  const kandidat = cariKandidat(siap, k);
  const fee = new Map((await db.select().from(s.clients)).map((c) => [c.profileId, c.feePersen]));
  const feeAwal = (id: string) => {
    const a = peta.get(id);
    const komisi = feeDariKomisi((a?.data as Record<string, unknown> | undefined)?.komisi);
    if (fee.has(id)) return { feePersen: fee.get(id)!, feeRupiah: null };
    return komisi ?? { feePersen: a?.klien ? "10" : null, feeRupiah: null };
  };
  const isi = (x: (typeof kandidat)[number]) => ({ aId: x.aId, bId: x.bId, viaId: x.viaId, jalur: x.jalur, skor: x.skor, faktor: x.faktor, alasan: x.alasan, peluang: x.peluang });
  const baru: typeof kandidat = [];
  for (const x of kandidat) {
    const id = ulang.get(`${x.aId}|${x.bId}`) ?? ulang.get(`${x.bId}|${x.aId}`);
    if (!id) { baru.push(x); continue; }
    const kini = new Date();
    await db.update(s.matches).set({ ...isi(x), status: "antrean", alasanLewati: null, createdAt: kini, updatedAt: kini }).where(eq(s.matches.id, id));
  }
  if (baru.length) await db.insert(s.matches).values(baru.map((x) => ({ ...isi(x), ...feeAwal(x.aId) })));

  // 3. AI memeriksa
  const ditolak = await tinjauAI(peta).catch((e) => { console.error("tinjau simpul", e); return [] as string[]; });
  const gugur = new Set(ditolak);
  return { baru: kandidat.filter((x) => !gugur.has(`${x.aId}|${x.bId}`)).length, disaring: tutup.length + ditolak.length };
}

/** AI memeriksa usulan yang lolos aturan. Kalau AI mati atau jawabannya tidak jelas, usulan tetap tampil dan diperiksa malam berikutnya. */
async function tinjauAI(peta: Map<string, typeof s.profiles.$inferSelect>): Promise<string[]> {
  if (!aiAktif()) return [];
  const antre = (await db.select().from(s.matches).where(eq(s.matches.status, "antrean")).orderBy(desc(s.matches.skor)))
    .filter((m) => !m.faktor.tinjau && !m.faktor.coach && peta.has(m.aId) && peta.has(m.bId)).slice(0, MAKS_TINJAU);
  if (!antre.length) return [];
  const tolak = await db.select().from(s.matches).where(and(eq(s.matches.status, "dilewati"), isNull(s.matches.disetujuiAt), sql`${s.matches.alasanLewati} not like ${AWAL_DISARING + "%"}`)).orderBy(desc(s.matches.updatedAt)).limit(15);
  const ringkas = (id: string) => { const p = peta.get(id); return p ? `${p.bisnis}${p.subIndustri ? ` (${p.subIndustri})` : ""}` : "-"; };
  const { teks } = await bacaPengetahuan();
  const daftar = antre.map((m, i) => `${i}. ${JSON.stringify({ bukti: m.alasan, jenis: m.jalur, A_penyedia: profilRingkas(peta.get(m.aId)!), B: profilRingkas(peta.get(m.bId)!) })}`).join("\n");
  const j = await tanya({ sistem: promptTinjau(teks, tolak.map((m) => `- ${ringkas(m.aId)} dan ${ringkas(m.bId)}: ${m.alasanLewati}`).join("\n")), riwayat: [{ peran: "coach", isi: `Usulan:\n${daftar}\n\nBalas dengan JSON saja.` }], json: true });
  if (!j) return [];
  const ditolak: string[] = [];
  for (const h of bacaTinjau(bacaJSON(j.teks), antre.length)) {
    const m = antre[h.i];
    if (!h.layak) ditolak.push(`${m.aId}|${m.bId}`);
    // Skor tetap dari aturan supaya bisa dijelaskan. AI hanya menyaring dan mempertajam langkahnya.
    const layak = m.peluang?.match(/\S+ belum ditandai layak dirujuk.*$/)?.[0];
    const catatan = [h.alasan, h.langkah && `Langkah: ${h.langkah}`, h.layak && layak].filter(Boolean).join(" ");
    await db.update(s.matches).set(h.layak ? { faktor: { ...m.faktor, tinjau: 1 }, ...(catatan ? { peluang: catatan } : {}) }
      : { status: "dilewati", alasanLewati: AWAL_DISARING + h.alasan, faktor: { ...m.faktor, tinjau: 1 }, updatedAt: new Date() })
      .where(and(eq(s.matches.id, m.id), eq(s.matches.status, "antrean")));
  }
  return ditolak;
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
