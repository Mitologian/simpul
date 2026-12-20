import "server-only";
import { claude } from "./claude";
import { deepseek } from "./deepseek";
import type { Penyedia, Permintaan } from "./jenis";

export type { Alat, Giliran, Jawaban, Permintaan, Penyedia } from "./jenis";
export { GalatAI } from "./jenis";

/**
 * Pilih penyedia dari pengaturan. Ganti model tanpa ubah kode:
 * AI_PENYEDIA=deepseek (bawaan) | claude, AI_MODEL opsional.
 * Kalau kunci penyedia terpilih tidak ada, kembalikan null.
 */
export function penyedia(): Penyedia | null {
  const pilih = (process.env.AI_PENYEDIA || "deepseek").toLowerCase();
  const model = process.env.AI_MODEL || undefined;
  if (pilih === "claude") return process.env.ANTHROPIC_API_KEY ? claude(process.env.ANTHROPIC_API_KEY, model) : null;
  return process.env.DEEPSEEK_API_KEY ? deepseek(process.env.DEEPSEEK_API_KEY, model) : null;
}

export const aiAktif = () => penyedia() !== null;

/** Ambil objek JSON pertama dari teks model. */
export function bacaJSON<T = Record<string, unknown>>(teks: string): T | null {
  const a = teks.indexOf("{");
  const b = teks.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(teks.slice(a, b + 1)) as T; } catch { return null; }
}

export async function tanya(p: Permintaan) {
  const ai = penyedia();
  if (!ai) return null;
  return ai.jalankan(p);
}
