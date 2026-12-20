"use server";
import { revalidatePath } from "next/cache";
import { desc, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { jawabAsisten, jawabTanpaAI } from "./asisten";
import { MAKS_HURUF } from "./baca-file";

/** Isi pesan untuk model. Hanya file terbaru yang dikirim utuh, supaya hemat token. */
function isiUntukAI(m: { isi: string; lampiran: { nama: string; teks: string } | null }, utuh: boolean) {
  if (!m.lampiran) return m.isi;
  return utuh
    ? `${m.isi}\n\n[Lampiran file: ${m.lampiran.nama}]\n${m.lampiran.teks}\n[Akhir lampiran]`
    : `${m.isi}\n\n[Lampiran file ${m.lampiran.nama} sudah dibahas sebelumnya]`;
}

/** Simpan pertanyaan Coach (bisa dengan lampiran file), minta jawaban asisten dengan riwayat singkat. */
export async function kirimPesan(form: FormData) {
  await wajibCoach();
  const nama = String(form.get("lampiranNama") ?? "").trim().slice(0, 200);
  const teks = String(form.get("lampiranTeks") ?? "").replace(/\r\n/g, "\n").trim().slice(0, MAKS_HURUF);
  const lampiran = nama && teks ? { nama, teks } : null;
  const isi = String(form.get("isi") ?? "").trim().slice(0, 4000) || (lampiran ? "Tolong analisa file ini." : "");
  if (!isi) return;
  await db.insert(s.chatMessages).values({ peran: "coach", isi, lampiran });
  const cepat = lampiran ? null : await jawabTanpaAI(isi);
  if (cepat) {
    await db.insert(s.chatMessages).values({ peran: "asisten", isi: cepat });
    revalidatePath("/");
    return;
  }
  const riwayat = (
    await db.select().from(s.chatMessages).where(inArray(s.chatMessages.jenis, ["chat", "laporan_pagi"])).orderBy(desc(s.chatMessages.createdAt)).limit(10)
  ).reverse();
  // Riwayat harus dimulai dari pesan Coach.
  while (riwayat.length && riwayat[0].peran !== "coach") riwayat.shift();
  const terakhirBerfile = riwayat.findLastIndex((m) => m.lampiran);
  const jawab =
    (await jawabAsisten(riwayat.map((m, i) => ({ peran: m.peran === "coach" ? "coach" : "asisten", isi: isiUntukAI(m, i === terakhirBerfile) })))) ??
    "Asisten AI aktif setelah kunci DeepSeek dipasang di pengaturan Cloudflare.";
  await db.insert(s.chatMessages).values({ peran: "asisten", isi: jawab });
  revalidatePath("/");
}
