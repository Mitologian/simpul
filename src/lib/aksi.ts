"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";

const segarkan = () => {
  revalidatePath("/", "layout");
};

const buatToken = () => randomBytes(16).toString("base64url");

/** Link sekali pakai, berlaku 7 hari. */
async function buatLink(v: { jenis: "optin" | "isi"; matchId?: string; sisi?: "a" | "b"; profileId?: string; kolom?: string[] }) {
  const token = buatToken();
  await db.insert(s.links).values({
    token,
    jenis: v.jenis,
    matchId: v.matchId,
    sisi: v.sisi,
    profileId: v.profileId,
    kolom: v.kolom ?? [],
    kedaluwarsaAt: new Date(Date.now() + 7 * 864e5),
  });
  return token;
}

/** Coach menyetujui simpul. Japri ke pembeli (sisi b) dulu. */
export async function setujuiSimpul(id: string) {
  await wajibCoach();
  await db.update(s.matches).set({ status: "japri", disetujuiAt: new Date(), updatedAt: new Date() }).where(eq(s.matches.id, id));
  await buatLink({ jenis: "optin", matchId: id, sisi: "b" });
  segarkan();
}

export async function lewatiSimpul(form: FormData) {
  await wajibCoach();
  const id = String(form.get("id"));
  const alasan = String(form.get("alasan") ?? "").slice(0, 300) || "Tanpa alasan";
  await db.update(s.matches).set({ status: "dilewati", alasanLewati: alasan, updatedAt: new Date() }).where(eq(s.matches.id, id));
  segarkan();
}

/** Setelah pembeli mau, buat link untuk penjual (klien Coach). */
export async function bukaJapriPenjual(id: string) {
  await wajibCoach();
  const [m] = await db.select().from(s.matches).where(eq(s.matches.id, id));
  const sudah = (await db.select().from(s.links).where(eq(s.links.matchId, id))).some((l) => l.sisi === "a");
  if (m?.jawabB === "mau" && !sudah) await buatLink({ jenis: "optin", matchId: id, sisi: "a" });
  segarkan();
}

export async function grupDibuat(id: string) {
  await wajibCoach();
  await db.update(s.matches).set({ status: "bertemu", grupAt: new Date(), tanyaHasilAt: new Date(Date.now() + 14 * 864e5), updatedAt: new Date() }).where(eq(s.matches.id, id));
  segarkan();
}

export async function ubahHasil(form: FormData) {
  await wajibCoach();
  const id = String(form.get("id"));
  const status = String(form.get("status")) as "bertemu" | "proposal" | "deal" | "gagal";
  if (!["bertemu", "proposal", "deal", "gagal"].includes(status)) return;
  const nilaiJt = Number(form.get("nilai") ?? 0);
  const set: Partial<typeof s.matches.$inferInsert> = { status, updatedAt: new Date() };
  if (nilaiJt > 0) set.nilai = Math.round(nilaiJt * 1e6);
  if (status === "deal") set.feeStatus = "belum";
  await db.update(s.matches).set(set).where(eq(s.matches.id, id));
  segarkan();
}

export async function feeMasuk(id: string) {
  await wajibCoach();
  await db.update(s.matches).set({ feeStatus: "masuk", feeMasukAt: new Date(), updatedAt: new Date() }).where(eq(s.matches.id, id));
  segarkan();
}

export async function tambahJadwal(form: FormData) {
  await wajibCoach();
  const profileId = String(form.get("profileId"));
  const tanggal = String(form.get("tanggal"));
  const jam = String(form.get("jam") || "10:00");
  if (!profileId || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return;
  await db.insert(s.schedules).values({
    profileId,
    mulai: new Date(`${tanggal}T${jam}:00+07:00`),
    tempat: String(form.get("tempat") ?? "") || null,
    agenda: String(form.get("agenda") ?? "") || null,
  });
  segarkan();
}

/** Link isi sendiri untuk kolom yang masih kosong (atau form lengkap kalau kosong). */
export async function linkIsiSendiri(profileId: string, kolom: string[] = []) {
  await wajibCoach();
  return buatLink({ jenis: "isi", profileId, kolom });
}
