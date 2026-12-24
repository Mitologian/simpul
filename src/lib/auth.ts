import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { authAktif, supabaseServer } from "./supabase";

export const emailCoach = () => (process.env.COACH_EMAIL ?? "").trim().toLowerCase();

/**
 * Pastikan yang membuka adalah Coach. Dipanggil di setiap halaman dan aksi sisi Coach.
 * Satu kali per permintaan (cache), jadi aman dipanggil di layout dan halaman sekaligus.
 * Tanpa Supabase (pengembangan lokal) login dilewati, tapi tidak pernah di produksi.
 */
export const wajibCoach = cache(async (): Promise<{ email: string }> => {
  if (!authAktif()) {
    if (process.env.NODE_ENV === "production") throw new Error("Login belum dikonfigurasi.");
    return { email: "dev@lokal" };
  }
  const sb = await supabaseServer();
  const { data, error } = await sb.auth.getUser();
  // Layanan login tidak terjangkau: tampilkan galat dengan tombol Coba lagi, bukan meminta Coach masuk ulang.
  if (error?.name === "AuthRetryableFetchError") throw new Error("Layanan login sedang tidak bisa dihubungi.");
  const email = data.user?.email?.toLowerCase();
  if (!email || email !== emailCoach()) redirect("/login");
  return { email };
});
