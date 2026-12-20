/** Jenis bersama untuk semua penyedia model AI. */

export type Alat = {
  nama: string;
  deskripsi: string;
  /** JSON Schema untuk input. */
  skema: { type: "object"; properties: Record<string, unknown>; required?: string[] };
  jalankan: (input: Record<string, unknown>) => Promise<unknown>;
};

export type Giliran = { peran: "coach" | "asisten"; isi: string };

export type Permintaan = {
  sistem: string;
  riwayat: Giliran[];
  alat?: Alat[];
  /** Minta jawaban berupa satu objek JSON. */
  json?: boolean;
  maksPutaran?: number;
};

export type Jawaban = {
  teks: string;
  alatDipakai: { nama: string; input: unknown }[];
  penyedia: string;
  model: string;
};

export interface Penyedia {
  nama: string;
  model: string;
  jalankan(p: Permintaan): Promise<Jawaban>;
}

export class GalatAI extends Error {}

/** Jalankan satu alat dan kembalikan hasil sebagai teks untuk model. */
export async function pakaiAlat(alat: Alat[] | undefined, nama: string, input: Record<string, unknown>) {
  const a = alat?.find((x) => x.nama === nama);
  if (!a) return { ok: false, isi: JSON.stringify({ galat: `Alat ${nama} tidak ada` }) };
  try {
    return { ok: true, isi: JSON.stringify(await a.jalankan(input)).slice(0, 60_000) };
  } catch (e) {
    return { ok: false, isi: JSON.stringify({ galat: e instanceof Error ? e.message : String(e) }) };
  }
}
