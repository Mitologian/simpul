"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { cariPeluang } from "./peluang";
import { STATUS_PELUANG } from "./tahap-peluang";

export async function ubahStatusPeluang(id: string, status: string, form?: FormData) {
  await wajibCoach();
  if (!(STATUS_PELUANG as readonly string[]).includes(status)) return;
  const alasan = form ? String(form.get("alasan") ?? "").trim().slice(0, 120) : "";
  await db.update(s.peluang).set({ status, catatan: ["dilewati", "gagal"].includes(status) ? alasan || null : null, updatedAt: new Date() }).where(eq(s.peluang.id, id));
  revalidatePath("/", "layout");
}

export async function cariPeluangSekarang() {
  await wajibCoach();
  const h = await cariPeluang(36);
  revalidatePath("/simpul");
  redirect(`/simpul?cari=${h.baru}:${h.dinilai}${h.galat ? `:${encodeURIComponent(h.galat)}` : ""}`);
}
