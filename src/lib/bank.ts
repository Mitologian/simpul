import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { FORM_DASAR, type Pertanyaan, type Syarat, type Tipe } from "./form";

/** Bank pertanyaan aktif dari database. Kalau tabel masih kosong, pakai bank awal. */
export async function bankPertanyaan(): Promise<Pertanyaan[]> {
  const rows = await db.select().from(s.questions).where(eq(s.questions.aktif, true)).orderBy(asc(s.questions.urutan));
  if (!rows.length) return FORM_DASAR;
  return rows.map((r) => ({
    kunci: r.kunci,
    teks: r.teks,
    tipe: r.tipe as Tipe,
    opsi: r.opsi,
    syarat: r.syarat as Syarat,
    kolomProfil: r.kolomProfil,
    urutan: r.urutan,
  }));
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
