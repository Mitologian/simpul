import { simpanKenalan } from "@/lib/kartu";
import { periksaIsian } from "@/lib/kartu-dasar";

export const dynamic = "force-dynamic";

const balas = (isi: object, status = 200) => Response.json(isi, { status, headers: { "cache-control": "no-store" } });

/** Isian tamu dari kartu nama. Jawabannya sama untuk orang baru dan lama, supaya nomor orang tidak bisa dicek dari luar. */
export async function POST(req: Request) {
  const teks = await req.text();
  if (teks.length > 4000) return balas({ ok: false, salah: [] }, 413);
  let x: unknown;
  try { x = JSON.parse(teks); } catch { return balas({ ok: false, salah: [] }, 400); }
  // Kolom jebakan yang tidak terlihat manusia. Bot mengira berhasil.
  if (x && typeof x === "object" && (x as Record<string, unknown>).situs) return balas({ ok: true, giliran: null });
  const p = periksaIsian(x);
  if (!p.ok) return balas({ ok: false, salah: p.salah }, 422);
  try {
    const h = await simpanKenalan(p.isian);
    return h === "penuh" ? balas({ ok: false, salah: [] }, 429) : balas({ ok: true, giliran: h.giliran });
  } catch (e) {
    console.error("simpan kenalan", e);
    return balas({ ok: false, salah: [] }, 500);
  }
}
