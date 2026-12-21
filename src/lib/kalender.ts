/** Kalender 121: tautan Google Calendar dan umpan ICS. Fungsi murni. */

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

const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Umpan ICS untuk langganan kalender (Google Calendar, Apple Calendar, Outlook). */
export function umpanIcs(acara: Acara[], sekarang = new Date()) {
  const baris = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Simpul//121//ID", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Simpul 121", "X-WR-TIMEZONE:Asia/Jakarta"];
  for (const a of acara) {
    baris.push(
      "BEGIN:VEVENT", `UID:${a.id}@simpul`, `DTSTAMP:${utc(sekarang)}`,
      `DTSTART:${utc(a.mulai)}`, `DTEND:${utc(new Date(a.mulai.getTime() + DURASI_MS))}`,
      `SUMMARY:${esc(judul(a))}`,
      ...(a.tempat ? [`LOCATION:${esc(a.tempat)}`] : []),
      ...(a.agenda ? [`DESCRIPTION:${esc(`Agenda: ${a.agenda}`)}`] : []),
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:121 sebentar lagi", "TRIGGER:-PT1H", "END:VALARM",
      "END:VEVENT",
    );
  }
  baris.push("END:VCALENDAR");
  // Baris ICS maksimal 75 byte, lanjutan diawali spasi.
  const lipat = (b: string) => (b.length <= 70 ? b : b.match(/.{1,70}/g)!.map((x, i) => (i ? " " + x : x)).join("\r\n"));
  return baris.map(lipat).join("\r\n") + "\r\n";
}
