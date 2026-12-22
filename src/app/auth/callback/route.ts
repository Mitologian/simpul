import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { supabaseServer } from "@/lib/supabase";
import { tujuanMasuk } from "@/lib/lanjut";

/** Link versi lama (PKCE): hanya berhasil di browser yang sama dengan tempat email diminta. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (code) {
    const sb = await supabaseServer();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(tujuanMasuk(await cookies()), req.url));
  }
  return NextResponse.redirect(new URL("/login?gagal=1", req.url));
}
