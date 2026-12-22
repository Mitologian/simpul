"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { bankUntuk, jawabanKeProfil, type Jawaban } from "./form";
import { FORM_PEMBELI, KOLOM_PEMBELI, barisPembeli } from "./pembeli-dasar";
import { buatLink } from "./link";

type Hasil = { ok: true } | { ok: false; galat: string[] };

/** Coach mengisi pembeli sendiri dari halaman pool pembeli. */
export async function simpanPembeliCoach(jawaban: Jawaban): Promise<Hasil> {
  await wajibCoach();
  const h = jawabanKeProfil(bankUntuk(FORM_PEMBELI), jawaban, [...KOLOM_PEMBELI]);
  const baris = barisPembeli(h);
  if (!baris.nama || !baris.perusahaan) h.galat.push("Nama dan nama perusahaan wajib diisi");
  if (h.galat.length) return { ok: false, galat: [...new Set(h.galat)] };
  await db.insert(s.pembeli).values({ ...baris, sumber: "coach" });
  revalidatePath("/pembeli");
  return { ok: true };
}

export async function buatLinkPembeli() {
  await wajibCoach();
  const t = await buatLink({ jenis: "isi", sisi: "pembeli" });
  redirect(`/pembeli/baru?t=${t}`);
}

export async function simpanCatatanPembeli(id: string, fd: FormData) {
  await wajibCoach();
  const catatan = String(fd.get("catatan") ?? "").trim().slice(0, 2000) || null;
  await db.update(s.pembeli).set({ catatan, updatedAt: new Date() }).where(eq(s.pembeli.id, id));
  revalidatePath(`/pembeli/${id}`);
}

export async function hapusPembeli(id: string) {
  await wajibCoach();
  await db.update(s.pembeli).set({ dihapusAt: new Date(), updatedAt: new Date() }).where(eq(s.pembeli.id, id));
  revalidatePath("/pembeli");
  redirect("/pembeli");
}
