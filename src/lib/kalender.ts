/** Tautan Google Calendar sekali ketuk (cadangan kalau skrip belum disambungkan). Fungsi murni. */

export type Acara = { id: string; nama: string; mulai: Date; tempat?: string | null; agenda?: string | null };

const DURASI_MS = 60 * 60 * 1000;
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const judul = (a: Acara) => `121 · ${a.nama}`;

/** Tautan sekali ketuk: membuka Google Calendar dengan acara terisi. */
export function gcalUrl(a: Acara) {
  const q = new URLSearchParams({ action: "TEMPLATE", text: judul(a), dates: `${utc(a.mulai)}/${utc(new Date(a.mulai.getTime() + DURASI_MS))}` });
  if (a.tempat) q.set("location", a.tempat);
  if (a.agenda) q.set("details", `Agenda: ${a.agenda}`);
  return `https://calendar.google.com/calendar/render?${q}`;
}
