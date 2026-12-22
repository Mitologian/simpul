import { perbaruiBobot, jalankanPencocokan } from "@/lib/pencocokan";
import { risetHarian } from "@/lib/riset";
import { cariPeluang } from "@/lib/peluang";
import { buatSimpulPembeli } from "@/lib/simpul-pembeli";

/**
 * Kerja malam (cron Cloudflare, 01.00 WIB): perbarui bobot skor, riset dalam batas harian,
 * cari peluang untuk Coach, lalu pencocokan supaya simpul baru siap di laporan pagi.
 */
export async function POST(req: Request) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia || req.headers.get("authorization") !== `Bearer ${rahasia}`) return new Response("Tidak diizinkan", { status: 401 });
  const bobot = await perbaruiBobot();
  const riset = await risetHarian();
  // Prioritas satu: peluang untuk Coach sendiri.
  const peluang = await cariPeluang(48).catch((e) => ({ galat: String(e) }));
  const cocok = await jalankanPencocokan();
  const pembeli = await buatSimpulPembeli().catch(() => -1);
  return Response.json({ bobot: { berubah: bobot.berubah, data: bobot.data }, riset, peluang, cocok, pembeli });
}
