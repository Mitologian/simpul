import { buatLaporanPagi } from "@/lib/asisten";

/**
 * Laporan pagi. Dipanggil cron Cloudflare (setiap hari 06.30 WIB) dengan
 * header Authorization: Bearer CRON_SECRET.
 */
export async function POST(req: Request) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia || req.headers.get("authorization") !== `Bearer ${rahasia}`) return new Response("Tidak diizinkan", { status: 401 });
  return Response.json(await buatLaporanPagi());
}
