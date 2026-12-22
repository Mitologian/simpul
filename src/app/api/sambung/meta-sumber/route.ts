import { LINGKUP } from "@/lib/mcp-dasar";
import { alamatMcp, asalApp } from "@/lib/sambungan";

/** /.well-known/oauth-protected-resource: memberi tahu Claude di mana meminta izin. */
export function GET(req: Request) {
  const asal = asalApp(req.headers, req.url);
  return Response.json({ resource: alamatMcp(asal), authorization_servers: [asal], scopes_supported: [LINGKUP], bearer_methods_supported: ["header"], resource_name: "Simpul" });
}
