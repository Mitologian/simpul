import { perbaruiBobot, jalankanPencocokan } from "@/lib/pencocokan";
import { risetHarian } from "@/lib/riset";

/**
 * Kerja malam (cron Cloudflare, 01.00 WIB): perbarui bobot skor, riset dalam batas harian,
 * lalu pencocokan supaya simpul baru siap di laporan pagi.
 */
export async function POST(req: Request) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia || req.headers.get("authorization") !== `Bearer ${rahasia}`) return new Response("Tidak diizinkan", { status: 401 });
  const bobot = await perbaruiBobot();
  const riset = await risetHarian();
  const cocok = await jalankanPencocokan();
  return Response.json({ bobot: { berubah: bobot.berubah, data: bobot.data }, riset, cocok });
}
