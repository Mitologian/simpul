import { galatRpc, jawabMcp } from "@/lib/mcp";
import { LINGKUP } from "@/lib/mcp-dasar";
import { asalApp, cekToken } from "@/lib/sambungan";

const MAKS = 200_000;

/** Koneksi Claude ke Network (MCP, Streamable HTTP tanpa sesi). Setiap permintaan wajib membawa token dari /sambung. */
export async function POST(req: Request) {
  if (!(await cekToken(req.headers.get("authorization")))) {
    const meta = `${asalApp(req.headers, req.url)}/.well-known/oauth-protected-resource/api/mcp`;
    return Response.json({ error: "invalid_token" }, { status: 401, headers: { "WWW-Authenticate": `Bearer resource_metadata="${meta}", scope="${LINGKUP}"` } });
  }
  const isi = await req.text();
  if (isi.length > MAKS) return Response.json(galatRpc(null, -32600, "Permintaan terlalu besar"), { status: 413 });
  let x: unknown;
  try { x = JSON.parse(isi); } catch { return Response.json(galatRpc(null, -32700, "JSON tidak terbaca"), { status: 400 }); }
  const r = await jawabMcp(x);
  return r ? Response.json(r, { headers: { "Cache-Control": "no-store" } }) : new Response(null, { status: 202 });
}

export const GET = () => new Response(null, { status: 405, headers: { Allow: "POST" } });
export const DELETE = GET;
