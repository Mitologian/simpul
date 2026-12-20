import { afterEach, describe, expect, it, vi } from "vitest";
import { deepseek } from "@/lib/ai/deepseek";
import { bacaJSON, penyedia } from "@/lib/ai";
import type { Alat } from "@/lib/ai";

const balas = (message: Record<string, unknown>) => new Response(JSON.stringify({ choices: [{ message, finish_reason: "stop" }] }), { status: 200 });

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("lapisan model AI", () => {
  it("memilih penyedia dari pengaturan, DeepSeek bawaan", () => {
    vi.stubEnv("AI_PENYEDIA", "");
    vi.stubEnv("DEEPSEEK_API_KEY", "x");
    expect(penyedia()?.nama).toBe("deepseek");
    expect(penyedia()?.model).toBe("deepseek-flash");
    vi.stubEnv("AI_PENYEDIA", "claude");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(penyedia()).toBeNull();
    vi.stubEnv("ANTHROPIC_API_KEY", "y");
    vi.stubEnv("AI_MODEL", "claude-sonnet-5-5");
    expect(penyedia()).toMatchObject({ nama: "claude", model: "claude-sonnet-5-5" });
  });

  it("DeepSeek menjalankan alat lalu menjawab, reasoning_content ikut dikirim balik", async () => {
    const kirim: Record<string, unknown>[] = [];
    const f = vi.fn(async (_u: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      kirim.push(body);
      if (kirim.length === 1) return balas({ role: "assistant", content: "", reasoning_content: "pikir", tool_calls: [{ id: "c1", type: "function", function: { name: "hitung", arguments: '{"industri":"F&B"}' } }] });
      return balas({ role: "assistant", content: "Ada 3 profil F&B." });
    });
    vi.stubGlobal("fetch", f);
    const alat: Alat[] = [{ nama: "hitung", deskripsi: "Hitung profil", skema: { type: "object", properties: { industri: { type: "string" } } }, jalankan: async (i) => ({ jumlah: 3, i }) }];
    const j = await deepseek("k").jalankan({ sistem: "s", riwayat: [{ peran: "coach", isi: "Berapa F&B?" }], alat });
    expect(j.teks).toBe("Ada 3 profil F&B.");
    expect(j.alatDipakai).toEqual([{ nama: "hitung", input: { industri: "F&B" } }]);
    const kedua = kirim[1].messages as Record<string, unknown>[];
    expect(kedua.at(-2)).toMatchObject({ role: "assistant", reasoning_content: "pikir" });
    expect(kedua.at(-1)).toMatchObject({ role: "tool", tool_call_id: "c1", content: JSON.stringify({ jumlah: 3, i: { industri: "F&B" } }) });
    expect(kirim[0].tools).toHaveLength(1);
  });

  it("bacaJSON mengambil objek dari teks", () => {
    expect(bacaJSON('Hasil:\n{"a":1}\nselesai')).toEqual({ a: 1 });
    expect(bacaJSON("tidak ada")).toBeNull();
  });
});
