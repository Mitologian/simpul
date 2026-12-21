"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";

export async function ubahTingkat(id: string, form: FormData) {
  await wajibCoach();
  const t = Math.round(Number(form.get("tingkat")));
  if (!(t >= 1 && t <= 5)) return;
  await db.update(s.referrals).set({ tingkat: t }).where(eq(s.referrals.id, id));
  revalidatePath("/121");
}

/** Sudah berterima kasih dan mengabari hasil ke perujuk. */
export async function sudahTerimaKasih(id: string) {
  await wajibCoach();
  await db.update(s.referrals).set({ terimaKasihAt: new Date() }).where(eq(s.referrals.id, id));
  revalidatePath("/121");
}
