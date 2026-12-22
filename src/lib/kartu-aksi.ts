"use server";
/** Aksi halaman Profil saya: simpan isi kartu nama, unggah foto, pilah kenalan. Hanya Coach. */
import { and, eq, lt, notInArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { bacaJSON, tanya } from "./ai";
import { wajibCoach } from "./auth";
import { bacaIsiKartu } from "./kartu";
import { perluTerjemah, skemaIsi, type Dwi, type IsiKartu } from "./kartu-dasar";

const SISTEM = `Terjemahkan teks kartu nama bisnis dari Indonesia ke Inggris yang singkat dan alami. Nama orang, nama produk, dan judul buku tidak diterjemahkan. Jaga baris baru. Tanpa em dash. Balas JSON {"t": [..]} dengan jumlah dan urutan yang sama.`;

/** Isi bahasa Inggris untuk teks yang berubah. Satu panggilan AI, hanya kalau ada yang berubah. */
async function terjemahkan(daftar: Dwi[]): Promise<boolean> {
  if (!daftar.length) return true;
  try {
    const j = await tanya({ sistem: SISTEM, riwayat: [{ peran: "coach", isi: JSON.stringify(daftar.map((x) => x.id)) }], json: true });
    const t = j ? bacaJSON<{ t?: unknown }>(j.teks)?.t : null;
    if (!Array.isArray(t) || t.length !== daftar.length || !t.every((x) => typeof x === "string")) throw new Error("jawaban tidak sesuai");
    daftar.forEach((x, i) => { x.en = (t[i] as string).replace(/\s*\u2014\s*/g, ", ").trim(); });
    return true;
  } catch (e) {
    console.error("terjemah kartu", e);
    // Inggris yang lama sudah tidak cocok. Lebih baik tampil Indonesia daripada terjemahan yang salah.
    daftar.forEach((x) => { x.en = ""; });
    return false;
  }
}

export type HasilSimpan = { ok: true; isi: IsiKartu; pesan: string } | { ok: false; galat: string };

export async function simpanIsiKartu(mentah: unknown): Promise<HasilSimpan> {
  await wajibCoach();
  const h = skemaIsi.safeParse(mentah);
  if (!h.success) return { ok: false, galat: "Ada isian yang terlalu panjang atau tidak dikenali. Periksa lagi." };
  const ubah = perluTerjemah(await bacaIsiKartu(), h.data);
  const beres = await terjemahkan(ubah);
  const cek = skemaIsi.safeParse(h.data);
  if (!cek.success) return { ok: false, galat: "Terjemahan Inggris terlalu panjang. Isi sendiri versi Inggrisnya." };
  await db.insert(s.settings).values({ kunci: "kartu", nilai: cek.data }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: cek.data, updatedAt: new Date() } });
  // Foto yang tidak lagi dipakai dibuang. Yang baru diunggah dibiarkan sehari.
  const pakai = [...new Set(JSON.stringify(cek.data).match(/(?<=kartu\/foto\/)[0-9a-f-]{36}/g) ?? [])];
  await db.delete(s.kartuFoto).where(and(lt(s.kartuFoto.createdAt, new Date(Date.now() - 864e5)), pakai.length ? notInArray(s.kartuFoto.id, pakai) : undefined));
  return { ok: true, isi: cek.data, pesan: !beres ? "Tersimpan. Terjemahan Inggris belum jadi, sementara tampil bahasa Indonesia." : ubah.length ? "Tersimpan. Versi Inggris ikut diperbarui." : "Tersimpan." };
}

/** Foto dari browser, sudah dikecilkan menjadi JPEG. */
export async function unggahFotoKartu(dataUrl: string): Promise<{ ok: true; f: string } | { ok: false; galat: string }> {
  await wajibCoach();
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || m[2].length > 700_000) return { ok: false, galat: "Foto terlalu besar atau tidak terbaca." };
  const [r] = await db.insert(s.kartuFoto).values({ mime: m[1], isi: m[2] }).returning({ id: s.kartuFoto.id });
  return { ok: true, f: `/api/publik/kartu/foto/${r.id}` };
}

/** Kenalan "Lainnya" dipindah Coach ke Network atau pool pembeli, atau diabaikan. */
export async function pilahKenalan(f: FormData) {
  await wajibCoach();
  const id = String(f.get("id") ?? ""), ke = String(f.get("ke") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(id) || !["network", "pembeli", "abaikan"].includes(ke)) return;
  // Ubah status dulu secara atomik supaya klik ganda tidak membuat dua profil.
  const [k] = await db.update(s.kenalan).set({ status: ke === "abaikan" ? "abaikan" : "masuk" }).where(and(eq(s.kenalan.id, id), eq(s.kenalan.status, "pilah"))).returning();
  if (k && ke === "network") {
    const [p] = await db.insert(s.profiles).values({ nama: k.nama, bisnis: k.bisnis || "-", wa: k.wa, sumber: "isi_sendiri", kenalCoach: true, kedalaman: 1 }).returning({ id: s.profiles.id });
    await db.update(s.kenalan).set({ profileId: p.id }).where(eq(s.kenalan.id, k.id));
  } else if (k && ke === "pembeli") {
    const [p] = await db.insert(s.pembeli).values({ nama: k.nama, perusahaan: k.bisnis || "-", wa: k.wa, sumber: "isi_sendiri" }).returning({ id: s.pembeli.id });
    await db.update(s.kenalan).set({ pembeliId: p.id }).where(eq(s.kenalan.id, k.id));
  }
  revalidatePath("/", "layout");
}
