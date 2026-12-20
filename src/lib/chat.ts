"use server";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";

/** Simpan pertanyaan Coach dan jawaban asisten. */
export async function kirimPesan(form: FormData) {
  await wajibCoach();
  const isi = String(form.get("isi") ?? "").trim().slice(0, 4000);
  if (!isi) return;
  await db.insert(s.chatMessages).values({ peran: "coach", isi });
  const jawab = process.env.ANTHROPIC_API_KEY
    ? "Asisten AI sedang disiapkan. Jawaban dari database akan muncul di sini."
    : "Asisten AI aktif setelah kunci DeepSeek dipasang di pengaturan Cloudflare.";
  await db.insert(s.chatMessages).values({ peran: "asisten", isi: jawab });
  revalidatePath("/");
}
