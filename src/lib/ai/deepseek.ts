import "server-only";
import { GalatAI, pakaiAlat, type Jawaban, type Penyedia, type Permintaan } from "./jenis";

/** DeepSeek lewat format OpenAI (api.deepseek.com). Model bawaan: deepseek-flash. */
export function deepseek(kunci: string, model = "deepseek-flash"): Penyedia {
  return {
    nama: "deepseek",
    model,
    async jalankan(p: Permintaan): Promise<Jawaban> {
      // Pesan asisten dari API disimpan utuh (termasuk reasoning_content), wajib saat ada tools.
      const pesan: Record<string, unknown>[] = [
        { role: "system", content: p.sistem },
        ...p.riwayat.map((g) => ({ role: g.peran === "coach" ? "user" : "assistant", content: g.isi })),
      ];
      const tools = p.alat?.map((a) => ({ type: "function", function: { name: a.nama, description: a.deskripsi, parameters: a.skema } }));
      const dipakai: Jawaban["alatDipakai"] = [];
      for (let putaran = 0; putaran < (p.maksPutaran ?? 6); putaran++) {
        const r = await fetch(`${process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com"}/chat/completions`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${kunci}` },
          body: JSON.stringify({
            model,
            messages: pesan,
            ...(tools?.length ? { tools } : {}),
            ...(p.json ? { response_format: { type: "json_object" } } : {}),
            max_tokens: 8000,
          }),
          signal: AbortSignal.timeout(90_000),
        });
        if (!r.ok) throw new GalatAI(`DeepSeek ${r.status}: ${(await r.text()).slice(0, 300)}`);
        const data = (await r.json()) as { choices: { message: { content?: string | null; tool_calls?: { id: string; function: { name: string; arguments: string } }[] }; finish_reason: string }[] };
        const m = data.choices[0]?.message;
        if (!m) throw new GalatAI("DeepSeek tidak memberi jawaban");
        pesan.push(m as Record<string, unknown>);
        if (!m.tool_calls?.length) return { teks: m.content ?? "", alatDipakai: dipakai, penyedia: "deepseek", model };
        for (const c of m.tool_calls) {
          let input: Record<string, unknown> = {};
          try { input = JSON.parse(c.function.arguments || "{}"); } catch { /* input kosong */ }
          dipakai.push({ nama: c.function.name, input });
          const h = await pakaiAlat(p.alat, c.function.name, input);
          pesan.push({ role: "tool", tool_call_id: c.id, content: h.isi });
        }
      }
      throw new GalatAI("Terlalu banyak langkah alat");
    },
  };
}
