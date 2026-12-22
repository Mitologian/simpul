import "server-only";
import { randomBytes } from "node:crypto";
import { db, schema as s } from "@/db";

export const HARI_BERLAKU = 7;

/** Link tanpa login. Bawaan sekali pakai dan berlaku 7 hari; jenis "koneksi" tetap sampai diganti. */
export async function buatLink(v: { jenis: "optin" | "isi" | "koneksi"; matchId?: string; sisi?: "a" | "b" | "bni" | "pembeli"; profileId?: string; kolom?: string[]; hari?: number; token?: string }) {
  const token = v.token ?? randomBytes(16).toString("base64url");
  await db.insert(s.links).values({
    token,
    jenis: v.jenis,
    matchId: v.matchId,
    sisi: v.sisi,
    profileId: v.profileId,
    kolom: v.kolom ?? [],
    kedaluwarsaAt: new Date(Date.now() + (v.hari ?? HARI_BERLAKU) * 864e5),
  });
  return token;
}
