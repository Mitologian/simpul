"use server";
import { revalidatePath } from "next/cache";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { buatLink } from "./link";
import { jejakSimpul } from "./jejak";
import { sinkronJadwal } from "./gcal";

const segarkan = () => {
  revalidatePath("/", "layout");
};

/** Coach menyetujui simpul. Japri ke pembeli (sisi b) dulu. */
export async function setujuiSimpul(id: string) {
  await wajibCoach();
  await db.update(s.matches).set({ status: "japri", disetujuiAt: new Date(), updatedAt: new Date() }).where(eq(s.matches.id, id));
  await buatLink({ jenis: "optin", matchId: id, sisi: "b" });
  await jejakSimpul(id, (n) => `Mulai dikenalkan dengan ${n}`);
  segarkan();
}

export async function lewatiSimpul(form: FormData) {
  await wajibCoach();
  const id = String(form.get("id"));
  const alasan = String(form.get("alasan") ?? "").slice(0, 300) || "Tanpa alasan";
  await db.update(s.matches).set({ status: "dilewati", alasanLewati: alasan, updatedAt: new Date() }).where(eq(s.matches.id, id));
  await jejakSimpul(id, (n) => `Coach tidak jadi mengenalkan dengan ${n}`, alasan);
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
  await jejakSimpul(id, (n) => `Dikenalkan lewat grup dengan ${n}`);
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
  const penjelasan = String(form.get("penjelasan") ?? "").replace(/\r/g, "").trim().slice(0, 2000);
  const judul = { bertemu: "Sudah bertemu dengan", proposal: "Proposal dikirim, dengan", deal: "Deal dengan", gagal: "Tidak jadi dengan" }[status];
  await jejakSimpul(id, (n) => `${judul} ${n}`, [nilaiJt > 0 && ["proposal", "deal"].includes(status) ? `Nilai Rp ${nilaiJt.toLocaleString("id-ID")} juta` : "", penjelasan].filter(Boolean).join(". "));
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
  const [baru] = await db.insert(s.schedules).values({
    profileId,
    mulai: new Date(`${tanggal}T${jam}:00+07:00`),
    tempat: String(form.get("tempat") ?? "") || null,
    agenda: String(form.get("agenda") ?? "") || null,
  }).returning({ id: s.schedules.id });
  await sinkronJadwal(baru.id);
  segarkan();
}

/** Batalkan jadwal. Acara di Google Calendar ikut dihapus. */
export async function batalkanJadwal(id: string) {
  await wajibCoach();
  await db.update(s.schedules).set({ batalAt: new Date() }).where(eq(s.schedules.id, id));
  await sinkronJadwal(id);
  segarkan();
}

/** Link isi sendiri untuk kolom yang masih kosong (atau form lengkap kalau kosong). */
export async function linkIsiSendiri(profileId: string, kolom: string[] = []) {
  await wajibCoach();
  return buatLink({ jenis: "isi", profileId, kolom });
}

/** Dia menjawab lewat WhatsApp, bukan lewat link: Coach yang mencatat jawabannya. */
export async function catatJawaban(id: string, sisi: "a" | "b", jawab: "mau" | "tidak") {
  await wajibCoach();
  const [m] = await db.select().from(s.matches).where(eq(s.matches.id, id));
  if (!m || m.status !== "japri" || (sisi === "a" && m.jawabB !== "mau")) return;
  const kini = new Date();
  if (jawab === "tidak") {
    await db.update(s.matches).set({ ...(sisi === "b" ? { jawabB: "tidak" as const } : { jawabA: "tidak" as const }), status: "dilewati", alasanLewati: `${sisi === "b" ? "Pembeli" : "Penjual"} belum mau, dijawab lewat WhatsApp`, updatedAt: kini }).where(eq(s.matches.id, id));
  } else if (sisi === "b") {
    await db.update(s.matches).set({ jawabB: "mau", updatedAt: kini }).where(eq(s.matches.id, id));
    await bukaJapriPenjual(id);
  } else {
    await db.update(s.matches).set({ jawabA: "mau", status: "grup", updatedAt: kini }).where(eq(s.matches.id, id));
  }
  await jejakSimpul(id, (n, x) => (x === sisi ? (jawab === "mau" ? `Mau kenalan dengan ${n}` : `Belum mau kenalan dengan ${n}`) : jawab === "mau" ? `${n} mau kenalan dengannya` : `${n} belum mau kenalan`), "Dijawab lewat WhatsApp");
  // Link yang belum dipakai ditutup supaya jawabannya tidak tertimpa.
  await db.update(s.links).set({ dipakaiAt: kini }).where(and(eq(s.links.matchId, id), eq(s.links.sisi, sisi), isNull(s.links.dipakaiAt)));
  segarkan();
}

/** Link perkenalan yang kedaluwarsa dan belum dijawab diperpanjang 7 hari, alamatnya tetap sama. */
export async function perpanjangLink(token: string) {
  await wajibCoach();
  await db.update(s.links).set({ kedaluwarsaAt: new Date(Date.now() + 7 * 864e5) }).where(and(eq(s.links.token, token), isNull(s.links.dipakaiAt)));
  segarkan();
}
