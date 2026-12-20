import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { GalatAI, pakaiAlat, type Jawaban, type Penyedia, type Permintaan } from "./jenis";

/** Claude lewat SDK resmi. Model bawaan: claude-opus-5-5. */
export function claude(kunci: string, model = "claude-opus-5-5"): Penyedia {
  const client = new Anthropic({ apiKey: kunci });
  return {
    nama: "claude",
    model,
    async jalankan(p: Permintaan): Promise<Jawaban> {
      const pesan: Anthropic.Beta.BetaMessageParam[] = p.riwayat.map((g) => ({ role: g.peran === "coach" ? "user" : "assistant", content: g.isi }));
      const tools: Anthropic.Beta.BetaTool[] | undefined = p.alat?.map((a) => ({ name: a.nama, description: a.deskripsi, input_schema: a.skema }));
      const sistem = p.json ? `${p.sistem}\n\nJawab hanya dengan satu objek JSON, tanpa teks lain.` : p.sistem;
      const dipakai: Jawaban["alatDipakai"] = [];
      for (let putaran = 0; putaran < (p.maksPutaran ?? 6); putaran++) {
        const r = await client.beta.messages.create({
          model,
          max_tokens: 16000,
          system: sistem,
          messages: pesan,
          ...(tools?.length ? { tools } : {}),
          output_config: { effort: "medium" },
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        });
        if (r.stop_reason === "refusal") throw new GalatAI("Claude menolak permintaan ini");
        pesan.push({ role: "assistant", content: r.content });
        const panggil = r.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
        if (r.stop_reason !== "tool_use" || !panggil.length) {
          const teks = r.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map((b) => b.text).join("\n");
          return { teks, alatDipakai: dipakai, penyedia: "claude", model: r.model };
        }
        const hasil: Anthropic.Beta.BetaToolResultBlockParam[] = [];
        for (const b of panggil) {
          const input = (b.input ?? {}) as Record<string, unknown>;
          dipakai.push({ nama: b.name, input });
          const h = await pakaiAlat(p.alat, b.name, input);
          hasil.push({ type: "tool_result", tool_use_id: b.id, content: h.isi, ...(h.ok ? {} : { is_error: true }) });
        }
        pesan.push({ role: "user", content: hasil });
      }
      throw new GalatAI("Terlalu banyak langkah alat");
    },
  };
}
