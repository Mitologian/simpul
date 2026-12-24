"use server";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { hariIni } from "./format";
import { catatJejak } from "./jejak";
import { cariPeluang, sisaBelumDinilai } from "./peluang";
import { jalankanPencocokan, perbaruiBobot } from "./pencocokan";
import { geserHari } from "./rujukan";
import { STATUS_PELUANG, tahapPeluang } from "./tahap-peluang";

const JUDUL: Record<string, string> = { baru: "Dikembalikan ke usulan", ditawarkan: "Ditawarkan", berhasil: "Deal", gagal: "Loss", dilewati: "Dilewati" };

/** Ubah status peluang. Setiap perubahan otomatis masuk riwayat orangnya, beserta penjelasan dan langkah berikutnya. */
export async function ubahStatusPeluang(id: string, status: string, form?: FormData) {
  await wajibCoach();
  if (!(STATUS_PELUANG as readonly string[]).includes(status)) return;
  const t = (k: string, n: number) => (form ? String(form.get(k) ?? "").replace(/\r/g, "").trim().slice(0, n) : "");
  const [x] = await db.select().from(s.peluang).where(eq(s.peluang.id, id));
  if (!x || (x.status === status && !form)) return;
  const alasan = ["dilewati", "gagal"].includes(status) ? t("alasan", 120) || null : null;
  const penjelasan = ["berhasil", "gagal"].includes(status) ? t("penjelasan", 2000) || null : null;
  const langkah = t("langkah", 300);
  const batas = /^\d{4}-\d{2}-\d{2}$/.test(t("batas", 10)) ? t("batas", 10) : geserHari(hariIni(), 3);
  const kembali = status === "ditawarkan" && ["berhasil", "gagal"].includes(tahapPeluang(x));
  await db.transaction(async (tx) => {
    await tx.update(s.peluang).set({ status, catatan: alasan, penjelasan, updatedAt: new Date() }).where(eq(s.peluang.id, id));
    await catatJejak({ profileId: x.profileId, jenis: "peluang", judul: `${kembali ? "Dibuka lagi" : JUDUL[status]}: ${x.produk}`, teks: [alasan, penjelasan].filter(Boolean).join(". "), refId: id }, tx);
    if (langkah) await tx.insert(s.janji).values({ profileId: x.profileId, jenis: "janji", teks: langkah, batas });
  });
  revalidatePath("/", "layout");
}

/** Lengkapi penjelasan belakangan. Memperbarui catatan riwayat yang sama, bukan membuat baris baru. */
export async function simpanPenjelasan(id: string, form: FormData) {
  await wajibCoach();
  const penjelasan = String(form.get("penjelasan") ?? "").replace(/\r/g, "").trim().slice(0, 2000) || null;
  const [x] = await db.update(s.peluang).set({ penjelasan }).where(eq(s.peluang.id, id)).returning();
  if (!x) return;
  const [j] = await db.select().from(s.jejak).where(and(eq(s.jejak.refId, id), eq(s.jejak.jenis, "peluang"))).orderBy(desc(s.jejak.createdAt)).limit(1);
  if (j) await db.update(s.jejak).set({ teks: [x.catatan, penjelasan].filter(Boolean).join(". ") || null }).where(eq(s.jejak.id, j.id));
  revalidatePath("/", "layout");
}

/** Langkah 1 tombol Segarkan rekomendasi: usulan antar network dinilai ulang dengan data terbaru. */
export async function segarkanSimpul() {
  await wajibCoach();
  await perbaruiBobot();
  return jalankanPencocokan();
}

/** Langkah 2, diulang tombolnya sampai habis: satu kelompok profil per panggilan supaya setiap permintaan singkat. */
export async function segarkanPeluang() {
  await wajibCoach();
  const h = await cariPeluang(12);
  return { ...h, sisa: await sisaBelumDinilai() };
}
