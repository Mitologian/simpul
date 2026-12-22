import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, lt, or } from "drizzle-orm";
import { db, schema as s } from "@/db";

/**
 * Izin Claude membaca dan mengisi Network (OAuth 2.1, PKCE). Satu baris per izin yang Coach berikan.
 * Yang disimpan hanya sidik (hash) kode dan token, jadi isi tabel ini tidak bisa dipakai masuk.
 */
const t = s.koneksiClaude;
const UMUR_KODE = 5 * 60e3, UMUR_AKSES = 60 * 60e3, UMUR_SEGAR = 90 * 864e5, JEDA_ULANG = 60e3;
const sidik = (x: string) => createHash("sha256").update(x).digest("hex");
const acak = () => randomBytes(32).toString("base64url");
const nanti = (ms: number) => new Date(Date.now() + ms);

export type Token = { access_token: string; refresh_token: string; token_type: "Bearer"; expires_in: number; scope: string };

/** Alamat Simpul yang dilihat Claude. */
export function asalApp(h: Headers, url?: string) {
  const tetap = process.env.NEXT_PUBLIC_APP_URL;
  if (tetap) return new URL(tetap).origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : new URL(url!).origin;
}
export const alamatMcp = (asal: string) => `${asal}/api/mcp`;

export async function buatKode(challenge: string) {
  const kode = acak();
  // Izin yang tidak pernah selesai ditukar dibersihkan di sini.
  await db.delete(t).where(and(isNull(t.aksesHash), lt(t.kodeHabis, new Date())));
  await db.insert(t).values({ kodeHash: sidik(kode), kodeHabis: nanti(UMUR_KODE), challenge });
  return kode;
}

function tokenBaru(lingkup: string) {
  const akses = acak(), segar = acak();
  return {
    kolom: { aksesHash: sidik(akses), aksesHabis: nanti(UMUR_AKSES), segarHash: sidik(segar), segarHabis: nanti(UMUR_SEGAR) },
    token: { access_token: akses, refresh_token: segar, token_type: "Bearer", expires_in: UMUR_AKSES / 1000, scope: lingkup } satisfies Token,
  };
}

/** Tukar kode sekali pakai. Kode yang dipakai dua kali mencabut izinnya. */
export async function tukarKode(kode: string, verifier: string, lingkup: string): Promise<Token | null> {
  if (!kode || !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return null;
  const h = sidik(kode);
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const b = tokenBaru(lingkup);
  const ok = await db.update(t).set(b.kolom)
    .where(and(eq(t.kodeHash, h), eq(t.challenge, challenge), gt(t.kodeHabis, new Date()), isNull(t.aksesHash), isNull(t.dicabutAt))).returning({ id: t.id });
  if (ok.length) return b.token;
  await db.update(t).set({ dicabutAt: new Date() }).where(and(eq(t.kodeHash, h), isNull(t.dicabutAt)));
  return null;
}

/** Perbarui token. Token lama langsung mati; kalau muncul lagi setelah semenit, izinnya dicabut. */
export async function segarkan(segar: string, lingkup: string): Promise<Token | null> {
  if (!segar) return null;
  const h = sidik(segar);
  const b = tokenBaru(lingkup);
  const ok = await db.update(t).set({ ...b.kolom, segarLama: h })
    .where(and(eq(t.segarHash, h), gt(t.segarHabis, new Date()), isNull(t.dicabutAt))).returning({ id: t.id });
  if (ok.length) return b.token;
  await db.update(t).set({ dicabutAt: new Date() }).where(and(eq(t.segarLama, h), isNull(t.dicabutAt), lt(t.aksesHabis, nanti(UMUR_AKSES - JEDA_ULANG))));
  return null;
}

/** true kalau header Authorization membawa token yang masih berlaku. */
export async function cekToken(auth: string | null): Promise<boolean> {
  const m = /^Bearer ([A-Za-z0-9_-]{43})$/i.exec(auth ?? "");
  if (!m) return false;
  const [r] = await db.select({ id: t.id }).from(t).where(and(eq(t.aksesHash, sidik(m[1])), gt(t.aksesHabis, new Date()), isNull(t.dicabutAt)));
  if (!r) return false;
  await db.update(t).set({ dipakaiAt: new Date() }).where(and(eq(t.id, r.id), or(isNull(t.dipakaiAt), lt(t.dipakaiAt, nanti(-5 * 60e3)))));
  return true;
}

export const daftarSambungan = () => db.select({ id: t.id, createdAt: t.createdAt, dipakaiAt: t.dipakaiAt }).from(t)
  .where(and(isNull(t.dicabutAt), gt(t.segarHabis, new Date())));

export const putuskanSemua = () => db.update(t).set({ dicabutAt: new Date() }).where(isNull(t.dicabutAt));
