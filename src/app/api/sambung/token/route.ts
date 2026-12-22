import { BALIK, KLIEN, LINGKUP } from "@/lib/mcp-dasar";
import { alamatMcp, asalApp, segarkan, tukarKode } from "@/lib/sambungan";

const tolak = (error: string) => Response.json({ error }, { status: 400, headers: { "Cache-Control": "no-store" } });

/** Tukar kode izin atau token penyegar dengan token akses. */
export async function POST(req: Request) {
  const f = new URLSearchParams((await req.text()).slice(0, 10_000));
  const v = (k: string) => f.get(k) ?? "";
  if (v("client_id") !== KLIEN) return tolak("invalid_client");
  if (v("resource") && v("resource").replace(/\/$/, "") !== alamatMcp(asalApp(req.headers, req.url))) return tolak("invalid_target");
  let t;
  if (v("grant_type") === "authorization_code") t = v("redirect_uri") === BALIK ? await tukarKode(v("code"), v("code_verifier"), LINGKUP) : null;
  else if (v("grant_type") === "refresh_token") t = await segarkan(v("refresh_token"), LINGKUP);
  else return tolak("unsupported_grant_type");
  return t ? Response.json(t, { headers: { "Cache-Control": "no-store" } }) : tolak("invalid_grant");
}
