import "server-only";

export const BATAS_BYTE = 24 * 1024 * 1024;
export const transkripAktif = () => Boolean(process.env.OPENAI_API_KEY);

/** Ubah rekaman jadi teks lewat OpenAI. `petunjuk` membantu ejaan nama orang dan bisnis. */
export async function transkripsi(file: Blob, nama: string, petunjuk: string) {
  const kunci = process.env.OPENAI_API_KEY;
  if (!kunci) throw new Error("Kunci transkripsi belum dipasang");
  const f = new FormData();
  f.append("file", file, nama);
  f.append("model", process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-transcribe");
  f.append("language", "id");
  f.append("response_format", "json");
  if (petunjuk) f.append("prompt", petunjuk.slice(0, 800));
  const r = await fetch(`${process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"}/audio/transcriptions`, {
    method: "POST",
    headers: { authorization: `Bearer ${kunci}` },
    body: f,
    signal: AbortSignal.timeout(170_000),
  });
  if (!r.ok) throw new Error(`Transkripsi gagal (${r.status}): ${(await r.text()).slice(0, 200)}`);
  const j = (await r.json()) as { text?: string };
  return (j.text ?? "").trim();
}
