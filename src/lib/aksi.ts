"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { buatLink } from "./link";
import { matikanLinkKoneksi, prosesJawab } from "./koneksi";
import { jejakSimpul } from "./jejak";
import { sinkronJadwal } from "./gcal";

const segarkan = () => {
  revalidatePath("/", "layout");
};

/** Coach menyetujui simpul. Japri ke pembeli (sisi b) dulu. */
export async function setujuiSimpul(id: string) {
  await wajibCoach();
  await db.update(s.matches).set({ status: "japri", disetujuiAt: new Date(), updatedAt: new Date() }).where(and(eq(s.matches.id, id), eq(s.matches.status, "antrean")));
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

/** Coach membatalkan penutupan. Penanda `coach` membuat penyaringan otomatis tidak menyentuhnya lagi. */
export async function munculkanLagi(id: string) {
  await wajibCoach();
  const [m] = await db.select().from(s.matches).where(and(eq(s.matches.id, id), eq(s.matches.status, "dilewati"), isNull(s.matches.disetujuiAt)));
  if (!m) return;
  await db.update(s.matches).set({ status: "antrean", alasanLewati: null, faktor: { ...m.faktor, coach: 1 }, updatedAt: new Date() }).where(eq(s.matches.id, id));
  await jejakSimpul(id, (n) => `Coach memunculkan lagi usulan perkenalan dengan ${n}`);
  segarkan();
}

/** Coach memilih beberapa simpul untuk satu orang: semuanya jadi kartu di halaman koneksinya. */
export async function siapkanKartu(profileId: string, form: FormData) {
  await wajibCoach();
  const ids = form.getAll("m").map(String).filter((x) => /^[0-9a-f-]{36}$/i.test(x)).slice(0, 50);
  if (!ids.length) return;
  const kini = new Date();
  const jadi = await db.update(s.matches).set({ status: "japri", disetujuiAt: kini, updatedAt: kini })
    .where(and(inArray(s.matches.id, ids), eq(s.matches.bId, profileId), eq(s.matches.status, "antrean"))).returning({ id: s.matches.id });
  for (const m of jadi) await jejakSimpul(m.id, (n) => `Mulai dikenalkan dengan ${n}`);
  segarkan();
}

export async function gantiLinkKoneksi(profileId: string) {
  await wajibCoach();
  await matikanLinkKoneksi(profileId);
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
  await prosesJawab(id, sisi, jawab, { catatan: "Dijawab lewat WhatsApp" });
  segarkan();
}
