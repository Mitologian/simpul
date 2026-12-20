import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { FORM_DASAR, pakaiTambahan, type Pertanyaan, type Syarat, type Tipe } from "./form";

/** Bank pertanyaan aktif dari database. Kalau tabel masih kosong, pakai bank awal. */
export async function bankPertanyaan(): Promise<Pertanyaan[]> {
  const semua = await db.select().from(s.questions).orderBy(asc(s.questions.urutan));
  const rows = semua.filter((r) => r.aktif);
  const tambahan = await opsiTambahan();
  if (!rows.length) return pakaiTambahan(FORM_DASAR, tambahan);
  // Definisi di kode menang untuk pertanyaan bawaan, supaya perubahan teks dan tipe langsung berlaku.
  const kode = new Map(FORM_DASAR.map((q) => [q.kunci, q]));
  return pakaiTambahan(rows.map((r) => kode.get(r.kunci) ?? ({
    kunci: r.kunci,
    teks: r.teks,
    tipe: r.tipe as Tipe,
    opsi: r.opsi,
    syarat: r.syarat as Syarat,
    kolomProfil: r.kolomProfil,
    urutan: r.urutan,
  })).concat(FORM_DASAR.filter((q) => !semua.some((r) => r.kunci === q.kunci))).sort((a, b) => a.urutan - b.urutan), tambahan);
}

/** Opsi jawaban yang Coach tambahkan sendiri, per kunci pertanyaan. */
export async function opsiTambahan(): Promise<Record<string, string[]>> {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "opsi_tambahan"));
  return (r?.nilai ?? {}) as Record<string, string[]>;
}

/** Status link publik. */
export async function bacaLink(token: string, jenis: "isi" | "optin") {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return { status: "tidak_ada" as const };
  const [l] = await db.select().from(s.links).where(eq(s.links.token, token));
  if (!l || l.jenis !== jenis) return { status: "tidak_ada" as const };
  if (l.dipakaiAt) return { status: "dipakai" as const, link: l };
  if (l.kedaluwarsaAt.getTime() < Date.now()) return { status: "kedaluwarsa" as const, link: l };
  return { status: "ok" as const, link: l };
}
