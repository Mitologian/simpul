import "server-only";
import { asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { FORM_DASAR, bankUntuk, pakaiTambahan, type Pertanyaan, type Syarat, type Tipe } from "./form";
import { daftarBni } from "./bni-server";
import { FEE_AKTIF } from "./fitur";

/** Bank pertanyaan aktif dari database. Kalau tabel masih kosong, pakai bank awal. */
export async function bankPertanyaan(): Promise<Pertanyaan[]> {
  const semua = await db.select().from(s.questions).orderBy(asc(s.questions.urutan));
  const rows = semua.filter((r) => r.aktif && (FEE_AKTIF || r.kunci !== "fee"));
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

/** Token link BNI yang sedang aktif, null kalau belum dibuat atau sudah ditutup. */
export async function tokenBni(): Promise<string | null> {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "link_bni"));
  return typeof r?.nilai === "string" ? r.nilai : null;
}

/** Status link publik. */
export async function bacaLink(token: string, jenis: "isi" | "optin" | "koneksi") {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(token)) return { status: "tidak_ada" as const };
  const [l] = await db.select().from(s.links).where(eq(s.links.token, token));
  if (!l || l.jenis !== jenis) return { status: "tidak_ada" as const };
  // Link BNI dan halaman koneksi dibuka berkali-kali, jadi tidak pernah "sudah dipakai".
  if (l.dipakaiAt && l.sisi !== "bni" && l.jenis !== "koneksi") return { status: "dipakai" as const, link: l };
  if (l.kedaluwarsaAt.getTime() < Date.now()) return { status: "kedaluwarsa" as const, link: l };
  return { status: "ok" as const, link: l };
}

/** Pertanyaan untuk link isi sendiri. Link BNI menambah pertanyaan chapter setelah kontak. */
export async function bankIsian(l: { sisi: string | null; kolom: string[] }, prof?: { klien: boolean; data: unknown }) {
  const bank = bankUntuk(await bankPertanyaan(), { klien: prof?.klien ?? false, kolom: l.kolom, ...(l.kolom.length && prof ? { dataAda: Object.keys((prof.data ?? {}) as object) } : {}) });
  if (l.sisi !== "bni") return bank;
  // Region dulu, lalu hanya chapter di region itu. Region atau chapter baru boleh diketik (Lainnya).
  const d = await daftarBni();
  const peta: Record<string, string[]> = {};
  for (const [nama, region] of Object.entries(d.chapter)) if (region) (peta[region] ??= []).push(nama);
  for (const r of Object.keys(peta)) peta[r].sort();
  const chapter: Pertanyaan = { kunci: "chapter", teks: "Chapter BNI Anda?", tipe: "pilihan", opsi: [], syarat: { regionDulu: true, peta, tetapAda: true }, kolomProfil: null, urutan: 11 };
  return [...bank.filter((q) => q.kunci !== "chapter" && q.kunci !== "region"), chapter].sort((a, b) => a.urutan - b.urutan);
}
