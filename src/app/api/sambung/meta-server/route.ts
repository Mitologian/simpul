import { LINGKUP } from "@/lib/mcp-dasar";
import { asalApp } from "@/lib/sambungan";

/** /.well-known/oauth-authorization-server */
export function GET(req: Request) {
  const asal = asalApp(req.headers, req.url);
  return Response.json({
    issuer: asal, authorization_endpoint: `${asal}/sambung`, token_endpoint: `${asal}/api/sambung/token`, registration_endpoint: `${asal}/api/sambung/daftar`,
    response_types_supported: ["code"], grant_types_supported: ["authorization_code", "refresh_token"], code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"], scopes_supported: [LINGKUP],
  });
}
