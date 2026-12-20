import { redirect } from "next/navigation";
import { authAktif, supabaseServer } from "@/lib/supabase";
import { emailCoach } from "@/lib/auth";

async function kirimLink(form: FormData) {
  "use server";
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  // Link hanya dikirim ke email Coach. Pesan yang tampil sama, supaya tidak membocorkan.
  if (authAktif() && email && email === emailCoach()) {
    const sb = await supabaseServer();
    await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`, shouldCreateUser: true },
    });
  }
  redirect("/login?terkirim=1");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ terkirim?: string }> }) {
  const { terkirim } = await searchParams;
  if (!authAktif() && process.env.NODE_ENV !== "production") redirect("/");
  return (
    <main style={{ maxWidth: 420, paddingTop: "18vh" }}>
      <div className="logo" style={{ fontSize: 26 }}><i>●●</i>Simpul</div>
      {terkirim ? (
        <p className="muted" style={{ marginTop: 16 }}>Kalau email itu terdaftar, link masuk sudah dikirim. Buka email lalu klik linknya.</p>
      ) : (
        <form action={kirimLink} style={{ marginTop: 20 }}>
          <label className="l" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
          <button className="btn full" style={{ marginTop: 14 }}>Kirim link masuk</button>
        </form>
      )}
    </main>
  );
}
