"use server";
import { revalidatePath } from "next/cache";
import { desc, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { jawabAsisten } from "./asisten";

/** Simpan pertanyaan Coach, minta jawaban asisten dengan riwayat singkat. */
export async function kirimPesan(form: FormData) {
  await wajibCoach();
  const isi = String(form.get("isi") ?? "").trim().slice(0, 4000);
  if (!isi) return;
  await db.insert(s.chatMessages).values({ peran: "coach", isi });
  const riwayat = (
    await db.select().from(s.chatMessages).where(inArray(s.chatMessages.jenis, ["chat", "laporan_pagi"])).orderBy(desc(s.chatMessages.createdAt)).limit(16)
  ).reverse();
  // Riwayat harus dimulai dari pesan Coach.
  while (riwayat.length && riwayat[0].peran !== "coach") riwayat.shift();
  const jawab =
    (await jawabAsisten(riwayat.map((m) => ({ peran: m.peran === "coach" ? "coach" : "asisten", isi: m.isi })))) ??
    "Asisten AI aktif setelah kunci DeepSeek dipasang di pengaturan Cloudflare.";
  await db.insert(s.chatMessages).values({ peran: "asisten", isi: jawab });
  revalidatePath("/");
}
