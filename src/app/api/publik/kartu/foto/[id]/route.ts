import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [f] = /^[0-9a-f-]{36}$/.test(id) ? await db.select().from(s.kartuFoto).where(eq(s.kartuFoto.id, id)) : [];
  if (!f) return new Response("Tidak ada", { status: 404 });
  return new Response(Buffer.from(f.isi, "base64"), { headers: { "content-type": f.mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
}
