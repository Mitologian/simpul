import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { authAktif, supabaseServer } from "@/lib/supabase";
import { emailCoach } from "@/lib/auth";

const COOKIE_EMAIL = "simpul_login_email";

async function kirimLink(form: FormData) {
  "use server";
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  // Link hanya dikirim ke email Coach. Pesan yang tampil sama, supaya tidak membocorkan.
  if (authAktif() && email && email === emailCoach()) {
    const sb = await supabaseServer();
    await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`, shouldCreateUser: false },
    });
  }
  (await cookies()).set(COOKIE_EMAIL, email, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 60 * 30, path: "/login" });
  redirect("/login?terkirim=1");
}

/** Masuk dengan kode dari email. Bekerja di browser mana pun, tidak bergantung pada link. */
async function cekKode(form: FormData) {
  "use server";
  const store = await cookies();
  const email = store.get(COOKIE_EMAIL)?.value ?? "";
  const token = String(form.get("kode") ?? "").replace(/\D/g, "");
  if (!authAktif() || !email || email !== emailCoach() || token.length < 6) redirect("/login?terkirim=1&salah=1");
  const sb = await supabaseServer();
  const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
  if (error) redirect("/login?terkirim=1&salah=1");
  store.delete({ name: COOKIE_EMAIL, path: "/login" });
  redirect("/");
}

export default async function Login({ searchParams }: { searchParams: Promise<{ terkirim?: string; salah?: string; gagal?: string; ulang?: string }> }) {
  const { terkirim, salah, gagal, ulang } = await searchParams;
  if (!authAktif() && process.env.NODE_ENV !== "production") redirect("/");
  // Di HP, app yang dipasang sering terbuka ulang sesudah Coach mengecek email. Kolom kode harus tetap ada.
  const tungguKode = Boolean(terkirim) || (!ulang && (await cookies()).has(COOKIE_EMAIL));
  return (
    <main style={{ maxWidth: 420, paddingTop: "18vh" }}>
      <div className="logo" style={{ fontSize: 26 }}><i>●●</i>Simpul</div>
      {gagal && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 16 }}>Link masuk tidak bisa dipakai di browser ini. Pakai kode 6 digit dari email yang sama, atau minta link baru.</p>}
      {tungguKode ? (
        <>
          <p className="muted" style={{ marginTop: 16 }}>Kalau email itu terdaftar, email masuk sudah dikirim. Ketik kodenya di sini. Kalau membuka Simpul dari ikon di layar HP, pakai kode, bukan link: link membuka browser, bukan app ini.</p>
          <form action={cekKode} style={{ marginTop: 16 }}>
            <label className="l" htmlFor="kode">Kode dari email</label>
            <input id="kode" name="kode" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,12}" required />
            {salah && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 8 }}>Kode salah atau sudah kedaluwarsa.</p>}
            <button className="btn full" style={{ marginTop: 14 }}>Masuk</button>
          </form>
          <p className="sub" style={{ marginTop: 16 }}><a href="/login?ulang=1">Kirim kode baru</a></p>
        </>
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
