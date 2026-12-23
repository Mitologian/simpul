"use server";
import { and, eq, isNull, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { tokenBni } from "./bank";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { cariChapter, namaChapter } from "./bni";
import { catatChapter, daftarBni } from "./bni-server";
import { catatJejak } from "./jejak";
import { buatLink } from "./link";

const t = (f: FormData, k: string, maks = 400) => String(f.get(k) ?? "").replace(/\s+/g, " ").trim().slice(0, maks);
const nul = (v: string) => v || null;

async function dataBni(f: FormData, lama: Record<string, unknown>) {
  const bni = f.get("bni") === "1";
  const ketik = bni ? namaChapter(t(f, "chapter", 60)) : "";
  const chapter = ketik ? cariChapter(await daftarBni(), ketik)?.[0] ?? ketik : "";
  const region = chapter ? t(f, "region", 60) : "";
  if (chapter) await catatChapter(chapter, region);
  const { chapter: _c, region: _r, ...sisa } = lama; void _c; void _r;
  return { ...sisa, bni, ...(chapter ? { chapter } : {}), ...(region ? { region } : {}) };
}

/** Orang baru dari Network. */
export async function tambahOrang(f: FormData) {
  await wajibCoach();
  const nama = t(f, "nama", 120);
  if (!nama) redirect("/network/baru?galat=1");
  const [p] = await db.insert(s.profiles).values({
    nama, bisnis: t(f, "bisnis", 160) || "-", kenalCoach: true, kedalaman: 1, sumber: "coach", data: await dataBni(f, {}),
  }).returning({ id: s.profiles.id });
  revalidatePath("/", "layout");
  redirect(`/network/${p.id}/ubah`);
}

const NAMA_KOLOM: Record<string, string> = { nama: "Nama", bisnis: "Bisnis", industri: "Industri", subIndustri: "Sub-bidang", produk: "Produk", pembeliIdeal: "Pembeli ideal", b2: "B2B atau B2C", wilayah: "Wilayah", nilaiTransaksi: "Nilai transaksi", sedangMencari: "Sedang mencari", urgensi: "Urgensi", mitraSearah: "Mitra Searah", kota: "Kota", wa: "WhatsApp", email: "Email" };

/** Koreksi profil dari halaman detail. */
export async function ubahProfil(f: FormData) {
  await wajibCoach();
  const id = t(f, "id", 60);
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, id));
  if (!p) redirect("/network");
  const nama = t(f, "nama", 120) || p.nama;
  const kolom = { industri: nul(t(f, "industri", 120)), subIndustri: nul(t(f, "subIndustri", 120)), produk: nul(t(f, "produk", 600)), pembeliIdeal: nul(t(f, "pembeliIdeal", 600)), b2: nul(t(f, "b2", 20)), wilayah: nul(t(f, "wilayah", 200)), nilaiTransaksi: nul(t(f, "nilaiTransaksi", 200)), sedangMencari: nul(t(f, "sedangMencari", 600)), urgensi: nul(t(f, "urgensi", 60)), mitraSearah: nul(t(f, "mitraSearah", 600)), kota: nul(t(f, "kota", 120)), wa: nul(t(f, "wa", 40)), email: nul(t(f, "email", 160)) };
  const asal = { ...p.asalKolom, ...Object.fromEntries(Object.entries(kolom).filter(([k, v]) => v && v !== (p as Record<string, unknown>)[k]).map(([k]) => [k, "coach"])) };
  await db.update(s.profiles).set({
    nama, bisnis: t(f, "bisnis", 160) || p.bisnis, ...kolom,
    klien: f.get("klien") === "1", kenalCoach: f.get("kenal") === "1",
    data: await dataBni(f, (p.data ?? {}) as Record<string, unknown>), asalKolom: asal, ragu: [], updatedAt: new Date(),
  }).where(eq(s.profiles.id, id));
  const berubah = [["nama", nama, p.nama], ["bisnis", t(f, "bisnis", 160) || p.bisnis, p.bisnis], ...Object.entries(kolom).map(([k, v]) => [k, v, (p as Record<string, unknown>)[k] ?? null])].filter(([, a, b]) => a !== b).map(([k]) => NAMA_KOLOM[String(k)] ?? String(k));
  if (berubah.length) await catatJejak({ profileId: id, jenis: "profil", judul: "Data diubah Coach", teks: berubah.join(", ") });
  revalidatePath("/", "layout");
  redirect(`/network/${id}?diubah=1`);
}

export async function hapusProfil(f: FormData) {
  await wajibCoach();
  const id = t(f, "id", 60);
  await db.update(s.profiles).set({ dihapusAt: new Date(), updatedAt: new Date() }).where(eq(s.profiles.id, id));
  revalidatePath("/", "layout");
  redirect("/network?dihapus=1");
}

/** Gabungkan profil ini ke profil lain: semua 121, referral, jadwal, dan simpul pindah. */
export async function gabungProfil(f: FormData) {
  await wajibCoach();
  const asal = t(f, "id", 60);
  const pilih = t(f, "ke", 300).toLowerCase();
  const semua = await db.select().from(s.profiles).where(and(isNull(s.profiles.dihapusAt), sql`${s.profiles.id} <> ${asal}`));
  const tujuan = semua.find((x) => `${x.nama} · ${x.bisnis}`.toLowerCase() === pilih) ?? semua.find((x) => x.nama.toLowerCase() === pilih);
  if (!tujuan) redirect(`/network/${asal}/ubah?galat=gabung`);
  const [src] = await db.select().from(s.profiles).where(eq(s.profiles.id, asal));
  if (!src) redirect("/network");
  await db.transaction(async (tx) => {
    for (const tb of [s.sessions121, s.schedules, s.referrals]) await tx.update(tb).set({ profileId: tujuan.id }).where(eq(tb.profileId, asal));
    await tx.update(s.links).set({ profileId: tujuan.id }).where(eq(s.links.profileId, asal));
    await tx.update(s.researchJobs).set({ profileId: tujuan.id }).where(eq(s.researchJobs.profileId, asal));
    await tx.update(s.peluang).set({ profileId: tujuan.id }).where(eq(s.peluang.profileId, asal));
    await tx.update(s.janji).set({ profileId: tujuan.id }).where(eq(s.janji.profileId, asal));
    await tx.update(s.jejak).set({ profileId: tujuan.id }).where(eq(s.jejak.profileId, asal));
    await tx.update(s.kenalan).set({ profileId: tujuan.id }).where(eq(s.kenalan.profileId, asal));
    await tx.update(s.simpulPembeli).set({ penyediaId: tujuan.id }).where(and(eq(s.simpulPembeli.penyediaId, asal), sql`not exists (select 1 from simpul_pembeli x where x.pembeli_id = ${s.simpulPembeli.pembeliId} and x.penyedia_id = ${tujuan.id})`));
    await catatJejak({ profileId: tujuan.id, jenis: "profil", judul: `Digabung dengan data ${src.nama}, ${src.bisnis}` }, tx);
    await tx.delete(s.bekal).where(eq(s.bekal.profileId, asal));
    const [cl] = await tx.select().from(s.clients).where(eq(s.clients.profileId, tujuan.id));
    if (cl) await tx.delete(s.clients).where(eq(s.clients.profileId, asal)); else await tx.update(s.clients).set({ profileId: tujuan.id }).where(eq(s.clients.profileId, asal));
    // Simpul antara kedua profil dibuang, sisanya dipindah.
    await tx.delete(s.matches).where(or(and(eq(s.matches.aId, asal), eq(s.matches.bId, tujuan.id)), and(eq(s.matches.aId, tujuan.id), eq(s.matches.bId, asal))));
    await tx.update(s.matches).set({ aId: tujuan.id }).where(eq(s.matches.aId, asal));
    await tx.update(s.matches).set({ bId: tujuan.id }).where(eq(s.matches.bId, asal));
    await tx.update(s.matches).set({ viaId: tujuan.id }).where(eq(s.matches.viaId, asal));
    // Kolom kosong di tujuan diisi dari profil asal.
    const isi: Record<string, unknown> = {};
    for (const k of ["industri", "subIndustri", "wa", "email", "kota", "produk", "pembeliIdeal", "b2", "wilayah", "nilaiTransaksi", "sedangMencari", "urgensi", "mitraSearah"] as const) if (!tujuan[k] && src[k]) isi[k] = src[k];
    await tx.update(s.profiles).set({ ...isi, klien: tujuan.klien || src.klien, kedalaman: Math.max(tujuan.kedalaman, src.kedalaman), data: { ...(src.data ?? {}), ...(tujuan.data ?? {}) }, updatedAt: new Date() }).where(eq(s.profiles.id, tujuan.id));
    await tx.update(s.profiles).set({ dihapusAt: new Date(), idLama: null, updatedAt: new Date() }).where(eq(s.profiles.id, asal));
  });
  revalidatePath("/", "layout");
  redirect(`/network/${tujuan.id}?digabung=1`);
}

/** Link isi sendiri untuk orang baru: dia mengisi semua pertanyaan, profil dibuat saat dia kirim. */
export async function buatLinkOrangBaru() {
  await wajibCoach();
  const token = await buatLink({ jenis: "isi" });
  redirect(`/network/baru?t=${token}`);
}

/** Tutup link BNI: alamat pendek /i/bni dan alamat panjangnya sama-sama berhenti menerima isian. */
export async function tutupLinkBni() {
  await wajibCoach();
  await matikanLinkBni();
  redirect("/network/baru");
}

/** Buka link BNI: satu link untuk banyak orang, berlaku setahun, dibagikan sebagai /i/bni. */
export async function bukaLinkBni() {
  await wajibCoach();
  await matikanLinkBni();
  const token = await buatLink({ jenis: "isi", sisi: "bni", hari: 365 });
  await db.insert(s.settings).values({ kunci: "link_bni", nilai: token }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: token, updatedAt: new Date() } });
  redirect("/network/baru?bni=1");
}

async function matikanLinkBni() {
  const lama = await tokenBni();
  if (!lama) return;
  await db.update(s.links).set({ kedaluwarsaAt: new Date() }).where(eq(s.links.token, lama));
  await db.delete(s.settings).where(eq(s.settings.kunci, "link_bni"));
}
