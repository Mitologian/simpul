import "server-only";
import { randomInt } from "node:crypto";
import { and, desc, eq, gt, inArray, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { daftarSimpul } from "./data";
import { jejakSimpul } from "./jejak";
import { bisaJawab, isiKartu, namaLink, sisiDi, statusKoneksi, type Sisi } from "./koneksi-dasar";
import { buatLink } from "./link";

const ABJAD = "abcdefghjkmnpqrstuvwxyz23456789";
const kodeAcak = (n: number) => Array.from({ length: n }, () => ABJAD[randomInt(ABJAD.length)]).join("");

/**
 * Link halaman koneksi pribadi, mis. /o/andi-k7m3xq. Satu orang satu alamat tetap, sampai Coach menggantinya.
 * Kode acak wajib ada: tanpa login, nama saja bisa ditebak orang lain.
 */
export async function linkKoneksi(profileId: string) {
  const ada = await db.select({ token: s.links.token }).from(s.links)
    .where(and(eq(s.links.jenis, "koneksi"), eq(s.links.profileId, profileId), gt(s.links.kedaluwarsaAt, new Date())))
    .orderBy(desc(s.links.createdAt));
  // Link acak yang terkirim sebelum ada nama tetap berlaku, tapi yang ditampilkan ke Coach versi bernama.
  let token = ada.find((x) => /^[a-z0-9]+-[a-z0-9]{6}$/.test(x.token))?.token;
  if (!token) {
    const semua = await db.select({ id: s.profiles.id, nama: s.profiles.nama }).from(s.profiles).where(isNull(s.profiles.dihapusAt));
    const nama = namaLink(semua.find((x) => x.id === profileId)?.nama ?? "", semua.map((x) => x.nama));
    token = await buatLink({ jenis: "koneksi", profileId, hari: 3650, token: `${nama}-${kodeAcak(6)}` });
  }
  return `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/o/${token}`;
}

/** Isi halaman koneksi satu orang: kartu yang menunggu jawaban dan yang sudah dia mau. */
export async function koneksiOrang(profileId: string) {
  const rows = (await daftarSimpul({ profileId })).filter((r) => !r.a.dihapusAt && !r.b.dihapusAt);
  const isi = rows.map((r) => { const sisi = sisiDi(r.m, profileId)!; return { r, sisi, ...isiKartu(sisi, r.m.jalur, r.a, r.b) }; });
  return {
    terbuka: isi.filter((x) => bisaJawab(x.r.m, x.sisi)).map((x) => ({ id: x.r.m.id, kartu: x.kartu, namaLain: x.namaLain })),
    saya: isi.flatMap((x) => { const status = statusKoneksi(x.r.m, x.sisi); return status ? [{ id: x.r.m.id, judul: x.kartu.judul, subjudul: x.kartu.subjudul, status }] : []; }),
  };
}

/**
 * Simpan jawaban satu pihak, dari link maupun dicatat Coach. Yang butuh (b) dulu, lalu penyedia (a).
 * Pembaruan bersyarat supaya dua kali tekan atau dua perangkat tidak menimpa jawaban pertama.
 */
export async function prosesJawab(id: string, sisi: Sisi, jawab: "mau" | "tidak", opsi: { alasan?: string | null; catatan?: string | null; kabari?: boolean }): Promise<boolean> {
  const [m] = await db.select().from(s.matches).where(eq(s.matches.id, id));
  if (!m || !bisaJawab(m, sisi)) return false;
  const kini = new Date();
  const alasan = opsi.alasan ?? null;
  const siapa = sisi === "b" ? "Yang butuh" : "Penyedia";
  const ubah = await db.update(s.matches).set({
    ...(sisi === "b" ? { jawabB: jawab, alasanB: alasan } : { jawabA: jawab, alasanA: alasan }),
    ...(jawab === "tidak" ? { status: "dilewati" as const, alasanLewati: `${siapa} melewati: ${alasan ?? opsi.catatan ?? "tanpa alasan"}` } : sisi === "a" ? { status: "grup" as const } : {}),
    updatedAt: kini,
  }).where(and(eq(s.matches.id, id), eq(s.matches.status, "japri"), eq(sisi === "b" ? s.matches.jawabB : s.matches.jawabA, "belum"))).returning({ id: s.matches.id });
  if (!ubah.length) return false;
  // Link satu kartu versi lama ikut ditutup supaya tidak dijawab dua kali.
  await db.update(s.links).set({ dipakaiAt: kini }).where(and(eq(s.links.matchId, id), eq(s.links.sisi, sisi), isNull(s.links.dipakaiAt)));
  await jejakSimpul(id, (n, x) => (x === sisi ? (jawab === "mau" ? `Tertarik kenalan dengan ${n}` : `Melewati perkenalan dengan ${n}`) : jawab === "mau" ? `${n} tertarik kenalan dengannya` : `${n} melewati perkenalan ini`), alasan ?? opsi.catatan);
  if (opsi.kabari) {
    const orang = await db.select({ id: s.profiles.id, nama: s.profiles.nama }).from(s.profiles).where(inArray(s.profiles.id, [m.aId, m.bId]));
    const nama = (pid: string) => orang.find((x) => x.id === pid)?.nama ?? "-";
    const [saya, lain] = sisi === "b" ? [nama(m.bId), nama(m.aId)] : [nama(m.aId), nama(m.bId)];
    const isi = jawab === "tidak" ? `${saya} melewati perkenalan dengan ${lain}${alasan ? ` (${alasan})` : ""}.`
      : sisi === "b" ? `${saya} tertarik kenalan dengan ${lain}. Kartunya sudah masuk ke halaman ${lain}, tinggal dikabari dari halaman Simpul.`
      : `${saya} dan ${lain} sama-sama tertarik. Saatnya buat grup WhatsApp bertiga.`;
    await db.insert(s.chatMessages).values({ peran: "asisten", isi, jenis: "pengingat" });
  }
  return true;
}

/** Matikan link lama, misalnya karena diteruskan ke orang lain. Link baru dibuat saat dibutuhkan. */
export const matikanLinkKoneksi = (profileId: string) =>
  db.update(s.links).set({ kedaluwarsaAt: new Date() }).where(and(eq(s.links.jenis, "koneksi"), eq(s.links.profileId, profileId)));
