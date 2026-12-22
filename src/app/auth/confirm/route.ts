import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseServer } from "@/lib/supabase";
import { tujuanMasuk } from "@/lib/lanjut";

/** Link dari email (template: /auth/confirm?token_hash=...&type=email). Bekerja di browser mana pun. */
export async function GET(req: NextRequest) {
  const token_hash = req.nextUrl.searchParams.get("token_hash");
  const type = (req.nextUrl.searchParams.get("type") ?? "email") as EmailOtpType;
  if (token_hash) {
    const sb = await supabaseServer();
    const { error } = await sb.auth.verifyOtp({ token_hash, type });
    if (!error) return NextResponse.redirect(new URL(tujuanMasuk(await cookies()), req.url));
  }
  return NextResponse.redirect(new URL("/login?gagal=1", req.url));
}
