import "server-only";
import { redirect } from "next/navigation";
import { authAktif, supabaseServer } from "./supabase";

export const emailCoach = () => (process.env.COACH_EMAIL ?? "").trim().toLowerCase();

/**
 * Pastikan yang membuka adalah Coach. Dipanggil di setiap halaman dan aksi sisi Coach.
 * Tanpa Supabase (pengembangan lokal) login dilewati, tapi tidak pernah di produksi.
 */
export async function wajibCoach(): Promise<{ email: string }> {
  if (!authAktif()) {
    if (process.env.NODE_ENV === "production") throw new Error("Login belum dikonfigurasi.");
    return { email: "dev@lokal" };
  }
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email || email !== emailCoach()) redirect("/login");
  return { email };
}
