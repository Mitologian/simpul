import { BALIK, KLIEN, LINGKUP } from "@/lib/mcp-dasar";

/**
 * Pendaftaran klien OAuth. Tidak menyimpan apa pun: hanya Claude (alamat balik claude.ai) yang diterima,
 * dan semuanya mendapat client_id yang sama. Pengaman sebenarnya adalah persetujuan Coach di /sambung.
 */
export async function POST(req: Request) {
  const x = (await req.json().catch(() => null)) as { redirect_uris?: unknown } | null;
  const uri = Array.isArray(x?.redirect_uris) ? x.redirect_uris : [];
  if (!uri.length || uri.some((u) => u !== BALIK)) return Response.json({ error: "invalid_redirect_uri" }, { status: 400 });
  return Response.json({
    client_id: KLIEN, client_name: "Claude", redirect_uris: [BALIK], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none", scope: LINGKUP,
  }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
