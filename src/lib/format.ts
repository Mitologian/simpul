export const rp = (n: number) =>
  n >= 1e9 ? (n / 1e9).toFixed(1).replace(".", ",") + " M" : Math.round(n / 1e6) + "jt";
export const inisial = (nama: string) =>
  nama.split(" (")[0].split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
export const depan = (nama: string) => nama.split(" (")[0].split(" ")[0];
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const TZ = "Asia/Jakarta";
const bagian = (d: Date) => {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short" }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { y: +g("year"), m: +g("month"), d: +g("day"), jam: `${g("hour")}.${g("minute")}`, wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")) };
};
/** "20 Des" dari tanggal ISO (yyyy-mm-dd) atau Date. */
export const tgl = (v: string | Date) => {
  if (typeof v === "string") { const [, m, d] = v.split("-"); return `${+d} ${BLN[+m - 1]}`; }
  const b = bagian(v); return `${b.d} ${BLN[b.m - 1]}`;
};
export const tglPanjang = (d: Date) => { const b = bagian(d); return `${HARI[b.wd]}, ${b.d} ${BLN[b.m - 1]} ${b.y}`; };
export const jadwal = (d: Date) => { const b = bagian(d); return `${HARI[b.wd]}, ${b.d} ${BLN[b.m - 1]} · ${b.jam}`; };
/** Tanggal hari ini (yyyy-mm-dd) di zona waktu Coach. */
export const hariIni = (now = new Date()) => { const b = bagian(now); return `${b.y}-${String(b.m).padStart(2, "0")}-${String(b.d).padStart(2, "0")}`; };
/** Senin minggu ini (yyyy-mm-dd), zona waktu Coach. */
export const seninIni = (now = new Date()) => {
  const b = bagian(now); const d = new Date(Date.UTC(b.y, b.m - 1, b.d));
  d.setUTCDate(d.getUTCDate() - ((b.wd + 6) % 7)); return d.toISOString().slice(0, 10);
};
export const waUrl = (nomor: string | null | undefined, teks: string) =>
  "https://wa.me/" + String(nomor ?? "").replace(/\D/g, "").replace(/^0/, "62") + "?text=" + encodeURIComponent(teks);
export const DALAM = ["Belum kenal", "Kenal", "Paham", "Referral"];
