import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { COOKIE_LANJUT } from "@/lib/lanjut";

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
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await sb.auth.getUser();
  if (!data.user) {
    const masuk = NextResponse.redirect(new URL("/login", req.url));
    // Menyambungkan Claude: setelah login kembali ke halaman izin, bukan ke beranda.
    const { pathname, search } = req.nextUrl;
    if (pathname === "/sambung" && search) masuk.cookies.set(COOKIE_LANJUT, pathname + search, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 60 * 30, path: "/" });
    return masuk;
  }
  return res;
}

export const config = {
  // Halaman publik untuk user (isi sendiri, opt-in, kartu nama), login, dan berkas statis tidak diperiksa.
  matcher: ["/((?!login|auth|i/|o/|api/publik|api/cron|api/mcp$|api/sambung/|\\.well-known/|_next|vendor|ikon|favicon|icon|manifest|hi$|hi/|kartu/).*)"],
};
