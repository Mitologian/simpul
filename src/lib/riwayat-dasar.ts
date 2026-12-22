import type { schema as s } from "@/db";
import { hariIni, jadwal as fmtJadwal, tgl } from "./format";
import { judulSesi } from "./sesi-dasar";

export type Kelompok = "temu" | "peluang" | "simpul" | "lain";
export const KELOMPOK: [Kelompok | "", string][] = [["", "Semua"], ["temu", "Pertemuan"], ["peluang", "Peluang"], ["simpul", "Perkenalan"]];
type Sesi = typeof s.sessions121.$inferSelect;
export type Peristiwa = { kunci: string; waktu: Date; jenis: Kelompok; judul: string; teks?: string | null; href?: string; sesi?: Sesi };

const siang = (t: string) => new Date(`${t}T12:00:00+07:00`);
/** Data yang dicatat belakangan memakai tanggal kejadiannya, bukan waktu mengetiknya. */
const saat = (tanggal: string, dibuat: Date) => (hariIni(dibuat) === tanggal ? dibuat : siang(tanggal));

const SUMBER: Record<string, string> = { impor: "impor 121 tracker", isi_sendiri: "isian dia sendiri", coach: "Coach", riset: "riset AI" };

/** Gabungkan semua tabel yang menyebut orang ini jadi satu garis waktu, terbaru dulu. Fungsi murni. */
export function susunRiwayat(d: {
  profil: { createdAt: Date; sumber: string };
  sesi: Sesi[];
  jadwal: Pick<typeof s.schedules.$inferSelect, "id" | "mulai" | "tempat" | "agenda" | "batalAt" | "idLama" | "createdAt">[];
  janji: Pick<typeof s.janji.$inferSelect, "id" | "teks" | "batas" | "sesiId" | "selesaiAt" | "createdAt">[];
  referral: Pick<typeof s.referrals.$inferSelect, "id" | "arah" | "deskripsi" | "tanggal" | "terimaKasihAt" | "createdAt">[];
  jejak: Pick<typeof s.jejak.$inferSelect, "id" | "jenis" | "judul" | "teks" | "refId" | "createdAt">[];
  link: Pick<typeof s.links.$inferSelect, "token" | "jenis" | "createdAt">[];
  kenalan: Pick<typeof s.kenalan.$inferSelect, "id" | "createdAt">[];
}): Peristiwa[] {
  const judul = judulSesi(d.sesi);
  const p: Peristiwa[] = [
    ...d.sesi.map((x, i) => ({ kunci: `s${x.id}`, waktu: saat(x.tanggal, x.createdAt), jenis: "temu" as const, judul: judul[i], sesi: x })),
    // Jadwal lama dari impor sudah diwakili catatan 121-nya.
    ...d.jadwal.filter((x) => !x.idLama).map((x) => ({ kunci: `j${x.id}`, waktu: x.createdAt, jenis: "temu" as const, judul: `121 dijadwalkan: ${fmtJadwal(x.mulai)}`, teks: [x.tempat, x.agenda && `Agenda: ${x.agenda}`].filter(Boolean).join(" · ") })),
    ...d.jadwal.filter((x) => x.batalAt).map((x) => ({ kunci: `jb${x.id}`, waktu: x.batalAt!, jenis: "temu" as const, judul: `Jadwal 121 dibatalkan: ${fmtJadwal(x.mulai)}` })),
    ...d.janji.map((x) => ({ kunci: `y${x.id}`, waktu: x.createdAt, jenis: "lain" as const, judul: `Janji: ${x.teks}`, teks: x.selesaiAt ? null : `Belum selesai, paling lambat ${tgl(x.batas)}` })),
    ...d.janji.filter((x) => x.selesaiAt).map((x) => ({ kunci: `ys${x.id}`, waktu: x.selesaiAt!, jenis: "lain" as const, judul: `Janji selesai: ${x.teks}` })),
    ...d.referral.map((x) => ({ kunci: `r${x.id}`, waktu: saat(x.tanggal, x.createdAt), jenis: "simpul" as const, judul: x.arah === "masuk" ? "Dia memberi Coach referral" : "Coach memberi dia referral", teks: x.deskripsi })),
    ...d.referral.filter((x) => x.terimaKasihAt).map((x) => ({ kunci: `rt${x.id}`, waktu: x.terimaKasihAt!, jenis: "simpul" as const, judul: "Coach berterima kasih atas referralnya" })),
    ...d.jejak.map((x) => ({ kunci: `e${x.id}`, waktu: x.createdAt, jenis: (x.jenis === "peluang" || x.jenis === "simpul" ? x.jenis : "lain") as Kelompok, judul: x.judul, teks: x.teks })),
    ...d.link.filter((x) => x.jenis === "isi").map((x) => ({ kunci: `l${x.token}`, waktu: x.createdAt, jenis: "lain" as const, judul: "Link isi data dibuat untuk dia" })),
    ...d.kenalan.map((x) => ({ kunci: `k${x.id}`, waktu: x.createdAt, jenis: "lain" as const, judul: "Mengisi kartu nama Coach" })),
    { kunci: "awal", waktu: d.profil.createdAt, jenis: "lain" as const, judul: "Masuk ke Network", teks: `Sumber: ${SUMBER[d.profil.sumber] ?? d.profil.sumber}` },
  ];
  return p.map((x, i) => ({ x, i })).sort((a, b) => b.x.waktu.getTime() - a.x.waktu.getTime() || a.i - b.i).map(({ x }) => x);
}
