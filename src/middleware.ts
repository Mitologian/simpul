import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { ambilBerbatas } from "@/lib/ambil-berbatas";

/**
 * Pemeriksaan awal: perbarui sesi Supabase dan arahkan ke /login bila belum masuk.
 * Pemeriksaan sebenarnya ada di wajibCoach() pada setiap halaman dan aksi.
 *
 * Sengaja memakai middleware.ts (runtime edge), bukan proxy.ts: adapter Cloudflare (OpenNext)
 * baru resmi mendukung middleware edge. proxy.ts (runtime Node) masih eksperimental di sana.
 */
export async function middleware(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let res = NextResponse.next({ request: req });
  const sb = createServerClient(url, key, {
    global: { fetch: ambilBerbatas },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  // Tanda tangan sesi diperiksa di tempat (tanpa bolak-balik ke Supabase) kalau proyeknya memakai kunci asimetris;
  // kalau tidak, getClaims bertanya ke Supabase seperti getUser. wajibCoach() tetap memeriksa ke Supabase.
  const { data, error } = await sb.auth.getClaims();
  // Supabase tidak terjangkau atau terlalu lama: jangan dianggap keluar. wajibCoach() tetap memeriksa.
  if (error?.name === "AuthRetryableFetchError") return res;
  if (!data?.claims) return NextResponse.redirect(new URL("/login", req.url));
  return res;
}

export const config = {
  // Halaman publik untuk user (isi sendiri, opt-in, kartu nama), login, dan berkas statis tidak diperiksa.
  matcher: ["/((?!login|auth|i/|o/|api/publik|api/cron|_next|vendor|ikon|favicon|icon|manifest|hi$|hi/|kartu/|buka).*)"],
};
