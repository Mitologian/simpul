"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { buatBekal } from "./bekal";

/** Tandai janji Coach atau hasil menggantung sudah selesai. */
export async function selesaiJanji(id: string) {
  await wajibCoach();
  const [j] = await db.update(s.janji).set({ selesaiAt: new Date() }).where(and(eq(s.janji.id, id), isNull(s.janji.selesaiAt))).returning({ p: s.janji.profileId });
  if (j) revalidatePath(`/network/${j.p}`);
  revalidatePath("/");
}

/** Susun (ulang) bekal 121 lalu kembali ke halaman bekal. */
export async function susunBekal(profileId: string) {
  await wajibCoach();
  const r = await buatBekal(profileId);
  redirect(`/network/${profileId}/bekal${r.ok ? "" : `?galat=${encodeURIComponent(r.galat)}`}`);
}
