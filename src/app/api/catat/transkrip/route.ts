import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";
import { BATAS_BYTE, transkripsi } from "@/lib/transkrip";

/** Terima satu potongan rekaman (maks 24 MB), kembalikan teksnya. */
export async function POST(req: Request) {
  await wajibCoach();
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof Blob) || !file.size) return Response.json({ galat: "Rekaman kosong" }, { status: 400 });
  if (file.size > BATAS_BYTE) return Response.json({ galat: "Rekaman terlalu besar" }, { status: 413 });
  const pid = String(form.get("p") ?? "");
  const [p] = pid ? await db.select({ nama: s.profiles.nama, bisnis: s.profiles.bisnis }).from(s.profiles).where(eq(s.profiles.id, pid)) : [];
  const petunjuk = `Obrolan 121 bisnis berbahasa Indonesia antara Coach Dedy Dahlan${p ? ` dan ${p.nama} dari ${p.bisnis}` : ""}.`;
  try {
    const nama = file instanceof File && file.name ? file.name : file.type.includes("mp4") ? "rekaman.mp4" : "rekaman.webm";
    return Response.json({ teks: await transkripsi(file, nama, petunjuk) });
  } catch (e) {
    console.error("transkrip", e);
    return Response.json({ galat: e instanceof Error ? e.message : "Transkripsi gagal" }, { status: 502 });
  }
}
