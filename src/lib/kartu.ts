import "server-only";
import { and, count, desc, eq, gt, isNull, sql, type SQL } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { cariChapter, namaChapter } from "./bni";
import { daftarBni } from "./bni-server";
import { ISI_AWAL } from "./kartu-awal";
import { LABEL_ASAL, skemaIsi, type Isian, type IsiKartu } from "./kartu-dasar";
import { buatLink } from "./link";

/** Isi kartu nama. Kartu nama harus selalu terbuka, jadi galat database atau data rusak memakai isi awal. */
export async function bacaIsiKartu(): Promise<IsiKartu> {
  try {
    const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "kartu"));
    const h = r ? skemaIsi.safeParse(r.nilai) : null;
    if (h && !h.success) console.error("isi kartu rusak", h.error.issues.slice(0, 3));
    return h?.success ? h.data : ISI_AWAL;
  } catch (e) {
    console.error("baca isi kartu", e);
    return ISI_AWAL;
  }
}

/** Nama chapter untuk pilihan di isian tamu. */
export async function chapterKartu(): Promise<string[]> {
  try { return Object.keys((await daftarBni()).chapter).sort(); } catch { return []; }
}

export const samaWa = (kolom: typeof s.profiles.wa | typeof s.pembeli.wa, wa: string): SQL =>
  sql`regexp_replace(regexp_replace(coalesce(${kolom}, ''), '\\D', '', 'g'), '^(62)?0*', '') = ${wa.replace(/^62/, "")}`;

/** Batas isian per 10 menit dari semua tamu. Cukup longgar untuk satu acara besar. */
const MAKS_PER_10_MENIT = 80;
const HARI_LINK = 30;

export type HasilKenalan = { giliran: string | null };

/** Simpan orang baru dari kartu nama ke Network, pool pembeli, atau daftar yang perlu dipilah Coach. */
export async function simpanKenalan(i: Isian): Promise<HasilKenalan | "penuh"> {
  const kini = Date.now();
  const [{ n }] = await db.select({ n: count() }).from(s.kenalan).where(gt(s.kenalan.createdAt, new Date(kini - 6e5)));
  if (n >= MAKS_PER_10_MENIT) return "penuh";

  // Tombol tertekan dua kali atau koneksi putus lalu diulang: pakai catatan yang sama.
  const [ulang] = await db.select().from(s.kenalan)
    .where(and(eq(s.kenalan.wa, i.wa), eq(s.kenalan.nama, i.nama), eq(s.kenalan.bisnis, i.bisnis), eq(s.kenalan.asal, i.asal), gt(s.kenalan.createdAt, new Date(kini - 6e5))))
    .orderBy(desc(s.kenalan.createdAt)).limit(1);
  if (ulang) return { giliran: ulang.token ? `/i/${ulang.token}` : null };

  const kenal = i.chapter ? cariChapter(await daftarBni(), i.chapter) : null;
  const chapter = i.chapter ? kenal?.[0] ?? namaChapter(i.chapter) : null;
  const dasar = { nama: i.nama, wa: i.wa, bisnis: i.bisnis, asal: i.asal, chapter };
  const siapa = `${i.nama}${i.bisnis ? ` (${i.bisnis})` : ""}, ${i.asal === "bni" ? `BNI ${chapter}` : LABEL_ASAL[i.asal].toLowerCase()}`;
  let pesan: string, token: string | null = null;

  if (i.asal === "lain") {
    await db.insert(s.kenalan).values({ ...dasar, status: "pilah" });
    pesan = `Kenalan baru dari kartu nama: ${siapa}. Perlu dipilah di Profil saya, Kenalan.`;
  } else if (i.asal === "perusahaan") {
    const [ada] = await db.select({ id: s.pembeli.id, nama: s.pembeli.nama }).from(s.pembeli).where(and(isNull(s.pembeli.dihapusAt), samaWa(s.pembeli.wa, i.wa))).limit(1);
    const id = ada?.id ?? (await db.insert(s.pembeli).values({ nama: i.nama, perusahaan: i.bisnis, wa: i.wa, sumber: "isi_sendiri" }).returning({ id: s.pembeli.id }))[0].id;
    token = await buatLink({ jenis: "isi", sisi: "pembeli", hari: HARI_LINK });
    await db.insert(s.kenalan).values({ ...dasar, pembeliId: id, lama: Boolean(ada), token });
    pesan = ada ? `${siapa} membuka kartu nama lagi. Nomornya sudah ada di pool pembeli sebagai ${ada.nama}.` : `Kenalan baru dari kartu nama: ${siapa}. Masuk ke pool pembeli.`;
  } else {
    const [ada] = await db.select({ id: s.profiles.id, nama: s.profiles.nama }).from(s.profiles).where(and(isNull(s.profiles.dihapusAt), samaWa(s.profiles.wa, i.wa))).limit(1);
    let id = ada?.id, mirip: { nama: string } | undefined;
    if (!id) {
      [mirip] = await db.select({ nama: s.profiles.nama }).from(s.profiles).where(and(isNull(s.profiles.dihapusAt), sql`lower(${s.profiles.nama}) = ${i.nama.toLowerCase()}`)).limit(1);
      const data = i.asal === "bni" ? { bni: true, chapter, ...(kenal?.[1] ? { region: kenal[1] } : {}) } : {};
      const asalKolom = Object.fromEntries(["nama", "bisnis", "wa", ...Object.keys(data)].map((k) => [k, "isi_sendiri"]));
      [{ id }] = await db.insert(s.profiles).values({ nama: i.nama, bisnis: i.bisnis, wa: i.wa, data, asalKolom, sumber: "isi_sendiri", kenalCoach: true, kedalaman: 1 }).returning({ id: s.profiles.id });
    }
    // Nomor yang sudah tercatat tidak diberi link ke profilnya: isi lama tidak boleh terlihat atau tertimpa.
    token = await buatLink({ jenis: "isi", profileId: ada ? undefined : id, hari: HARI_LINK });
    await db.insert(s.kenalan).values({ ...dasar, profileId: id, lama: Boolean(ada), token });
    pesan = ada ? `${siapa} membuka kartu nama lagi. Nomornya sudah ada di Network sebagai ${ada.nama}.`
      : `Kenalan baru dari kartu nama: ${siapa}. Masuk ke Network.${mirip ? ` Ada nama yang sama di Network, cek apakah perlu digabung.` : ""}`;
  }
  await db.insert(s.chatMessages).values({ peran: "asisten", isi: pesan, jenis: "pengingat" });
  return { giliran: token ? `/i/${token}` : null };
}

/** Kenalan yang memegang link "Giliran Anda" ini. Galat dianggap tidak ada supaya link biasa tetap jalan. */
export async function kenalanDariToken(token: string) {
  try {
    const [k] = await db.select().from(s.kenalan).where(eq(s.kenalan.token, token)).limit(1);
    return k ?? null;
  } catch (e) {
    console.error("kenalan dari token", e);
    return null;
  }
}
