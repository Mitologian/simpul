"use server";
/**
 * Aksi halaman publik (tanpa login): isi profil sendiri dan opt-in perkenalan.
 * Keamanan bergantung pada token acak 128 bit. Link isi sekali pakai dan berlaku 7 hari, halaman koneksi tetap sampai Coach menggantinya.
 * Tanpa revalidatePath: halaman Coach selalu dirender per permintaan, dan halaman
 * publik harus tetap menampilkan ucapan terima kasih setelah link terpakai.
 */
import { and, count, eq, gt, isNotNull, isNull } from "drizzle-orm";
import { catatJejak } from "./jejak";
import { db, schema as s } from "@/db";
import { bacaLink, bankIsian } from "./bank";
import { KOLOM_KONTAK, bankUntuk, jawabanKeProfil, type Jawaban } from "./form";
import { FORM_PEMBELI, KOLOM_PEMBELI, barisPembeli, ringkasKebutuhan } from "./pembeli-dasar";
import { cariChapter, namaChapter } from "./bni";
import { catatChapter, daftarBni } from "./bni-server";
import { prosesJawab } from "./koneksi";
import { sisiDi } from "./koneksi-dasar";
import { ALASAN_OPTIN } from "./optin";
import { kenalanDariToken } from "./kartu";
import { isiYangKosong, rapikanWa } from "./kartu-dasar";
import { DICEK_FORM } from "./cocok";
import { orangSama } from "./rapikan-dasar";
import { buatSimpulPembeli } from "./simpul-pembeli";

type Hasil = { ok: true } | { ok: false; galat: string[] };

const PESAN_LINK = {
  tidak_ada: "Link tidak dikenal.",
  dipakai: "Link ini sudah dipakai. Terima kasih!",
  kedaluwarsa: "Link ini sudah kedaluwarsa. Minta link baru ke Coach.",
} as const;

const MAKS_BNI_10_MENIT = 400;

const depan = (n: string) => n.trim().split(/\s+/)[0];

async function profilSama(nama: string, wa: string) {
  const semua = await db.select({ id: s.profiles.id, nama: s.profiles.nama, wa: s.profiles.wa }).from(s.profiles).where(and(isNull(s.profiles.dihapusAt), isNotNull(s.profiles.wa)));
  const ada = semua.find((p) => orangSama(p, { nama, wa }));
  return ada ? (await db.select().from(s.profiles).where(eq(s.profiles.id, ada.id)))[0] : undefined;
}

const catatanBeda = (beda: string[]) => (beda.length ? ` Berbeda dengan catatan Anda, belum diubah: ${beda.join("; ").slice(0, 700)}.` : "");

async function kabariCoach(isi: string) {
  await db.insert(s.chatMessages).values({ peran: "asisten", isi, jenis: "pengingat" });
}

/** Tandai link terpakai secara atomik. false kalau sudah dipakai lebih dulu. */
async function pakaiLink(token: string) {
  const r = await db.update(s.links).set({ dipakaiAt: new Date() }).where(and(eq(s.links.token, token), isNull(s.links.dipakaiAt))).returning({ token: s.links.token });
  return r.length === 1;
}

export async function simpanIsian(token: string, jawaban: Jawaban): Promise<Hasil> {
  const r = await bacaLink(token, "isi");
  if (r.status !== "ok") return { ok: false, galat: [PESAN_LINK[r.status]] };
  const l = r.link;
  const [prof] = l.profileId ? await db.select().from(s.profiles).where(eq(s.profiles.id, l.profileId)) : [];
  const bank = await bankIsian(l, prof);
  const kontak = l.kolom.length ? KOLOM_KONTAK.filter((k) => l.kolom.includes(k)) : [...KOLOM_KONTAK];
  const h = jawabanKeProfil(bank, jawaban, kontak);
  if (!prof && (!h.profil.nama || !h.profil.bisnis)) h.galat.push("Nama dan nama bisnis wajib diisi");
  if (h.galat.length) return { ok: false, galat: [...new Set(h.galat)] };
  if (l.sisi !== "bni" && !(await pakaiLink(token))) return { ok: false, galat: [PESAN_LINK.dipakai] };
  if (l.sisi === "bni") {
    // Alamat /i/bni mudah ditebak, jadi kiriman beruntun dari program otomatis dibatasi.
    const [{ n }] = await db.select({ n: count() }).from(s.profiles).where(and(eq(s.profiles.sumber, "isi_sendiri"), gt(s.profiles.createdAt, new Date(Date.now() - 6e5))));
    if (n >= MAKS_BNI_10_MENIT) return { ok: false, galat: ["Sedang banyak yang mengisi. Coba kirim lagi beberapa menit lagi."] };
    // Link BNI: tandai member, chapter dengan ejaan resmi, region dari daftar chapter.
    const ketik = namaChapter(String(h.data.chapter ?? ""));
    const kenal = ketik ? cariChapter(await daftarBni(), ketik) : null;
    const chapter = kenal?.[0] ?? ketik;
    const regionPilih = typeof jawaban.region === "string" ? jawaban.region.replace(/\s+/g, " ").trim().slice(0, 60) : "";
    h.data = { ...h.data, bni: true, ...(chapter ? { chapter } : {}), ...(kenal?.[1] ? { region: kenal[1] } : regionPilih ? { region: regionPilih } : {}) };
    if (chapter) await catatChapter(chapter, kenal?.[1] ?? regionPilih);
  }

  // Pertanyaan versi baru sudah membedakan pembelian dan mitra, jadi tidak perlu diperiksa lagi.
  if (h.data.butuh) h.data.butuh_dicek = DICEK_FORM;
  const asal = Object.fromEntries([...Object.keys(h.profil), ...Object.keys(h.data)].filter((k) => k !== "butuh_dicek").map((k) => [k, "isi_sendiri"]));
  const jumlah = Object.keys(asal).length;
  const kenal = prof || l.sisi ? null : await kenalanDariToken(token);
  const dariKartu = kenal?.profileId ? await db.select().from(s.profiles).where(and(eq(s.profiles.id, kenal.profileId), isNull(s.profiles.dihapusAt))) : [];
  // Mengisi form dua kali (nama dan nomor sama) melengkapi profil yang ada, bukan membuat profil ganda.
  const lama = prof ? undefined : dariKartu[0] ?? (h.profil.wa ? await profilSama(h.profil.nama, h.profil.wa) : undefined);
  if (prof) {
    await db.update(s.profiles).set({
      ...h.profil,
      data: { ...prof.data, ...h.data },
      asalKolom: { ...prof.asalKolom, ...asal },
      izinBagikan: h.izinBagikan ?? prof.izinBagikan,
      ragu: prof.ragu.filter((k) => !(k in asal)),
      updatedAt: new Date(),
    }).where(eq(s.profiles.id, prof.id));
    await catatJejak({ profileId: prof.id, jenis: "profil", judul: "Mengisi data lewat link", teks: `${jumlah} isian tersimpan` });
    await kabariCoach(`${prof.nama} mengisi profil lewat link: ${jumlah} isian tersimpan.`);
  } else if (lama) {
    // Dari kartu nama dengan nomor yang sudah tercatat: hanya isi bagian yang masih kosong.
    const a = isiYangKosong(lama, h.profil), b = isiYangKosong(lama.data, h.data);
    // Nomor yang sama dengan penulisan lain bukan perbedaan.
    a.beda = a.beda.filter((x) => !x.startsWith("wa:") || rapikanWa(lama.wa ?? "") !== rapikanWa(h.profil.wa ?? ""));
    // Isian rutin yang lama tetap dipakai, jadi tanda sudah jelas dari form ini tidak berlaku untuknya.
    if (!("butuh" in b.isi)) delete b.isi.butuh_dicek;
    b.beda = b.beda.filter((x) => !x.startsWith("butuh_dicek"));
    const baru = [...Object.keys(a.isi), ...Object.keys(b.isi)].filter((x) => x !== "butuh_dicek");
    await db.update(s.profiles).set({
      ...a.isi, data: { ...lama.data, ...b.isi }, asalKolom: { ...lama.asalKolom, ...Object.fromEntries(baru.map((k) => [k, "isi_sendiri"])) },
      izinBagikan: lama.izinBagikan.length ? lama.izinBagikan : h.izinBagikan ?? [], updatedAt: new Date(),
    }).where(eq(s.profiles.id, lama.id));
    await catatJejak({ profileId: lama.id, jenis: "profil", judul: dariKartu.length ? "Mengisi data dari kartu nama" : "Mengisi form lagi", teks: `${baru.length} isian baru` });
    await kabariCoach(`${lama.nama} ${dariKartu.length ? "mengisi profil dari kartu nama" : "mengisi form lagi"}: ${baru.length} isian baru tersimpan.${catatanBeda([...a.beda, ...b.beda])}`);
  } else {
    const { nama, bisnis, ...lain } = h.profil;
    await db.insert(s.profiles).values({ nama, bisnis, ...lain, data: h.data, asalKolom: asal, izinBagikan: h.izinBagikan ?? [], sumber: "isi_sendiri", kenalCoach: true, kedalaman: 1 });
    await kabariCoach(`Profil baru masuk lewat ${l.sisi === "bni" ? "link BNI" : "link"}: ${nama} (${bisnis})${h.data.chapter ? `, BNI ${h.data.chapter}` : ""}.`);
  }
  return { ok: true };
}

const rapiAlasan = (alasan: unknown) => (Array.isArray(alasan) ? alasan : []).filter((x) => ALASAN_OPTIN.includes(x)).join(", ") || null;

/** Jawaban dari link satu kartu versi lama. */
export async function jawabOptin(token: string, jawab: "mau" | "tidak", alasan: string[] = []): Promise<Hasil> {
  if (jawab !== "mau" && jawab !== "tidak") return { ok: false, galat: ["Jawaban tidak dikenal."] };
  const r = await bacaLink(token, "optin");
  if (r.status !== "ok") return { ok: false, galat: [PESAN_LINK[r.status]] };
  const l = r.link;
  if (!l.matchId || (l.sisi !== "a" && l.sisi !== "b")) return { ok: false, galat: [PESAN_LINK.tidak_ada] };
  const ok = await prosesJawab(l.matchId, l.sisi, jawab, { alasan: rapiAlasan(alasan), kabari: true });
  return ok ? { ok: true } : { ok: false, galat: ["Perkenalan ini sudah ditutup atau sudah dijawab."] };
}

/** Jawaban dari halaman koneksi pribadi. Hanya kartu milik pemilik link yang bisa dijawab. */
export async function jawabKoneksi(token: string, matchId: string, jawab: "mau" | "tidak", alasan: string[] = []): Promise<Hasil> {
  if ((jawab !== "mau" && jawab !== "tidak") || !/^[0-9a-f-]{36}$/i.test(String(matchId))) return { ok: false, galat: ["Jawaban tidak dikenal."] };
  const r = await bacaLink(String(token), "koneksi");
  if (r.status !== "ok" || !r.link.profileId) return { ok: false, galat: ["Link ini sudah diganti. Minta link baru ke Coach."] };
  const [m] = await db.select().from(s.matches).where(eq(s.matches.id, matchId));
  const sisi = m ? sisiDi(m, r.link.profileId) : null;
  if (!m || !sisi) return { ok: false, galat: ["Kartu tidak dikenal."] };
  const ok = await prosesJawab(m.id, sisi, jawab, { alasan: rapiAlasan(alasan), kabari: true });
  return ok ? { ok: true } : { ok: false, galat: ["Kartu ini sudah dijawab atau sudah ditutup. Muat ulang halaman."] };
}

/** Pembeli korporat mengisi sendiri lewat link (sisi "pembeli"). Masuk tabel pembeli, bukan profiles. */
export async function simpanIsianPembeli(token: string, jawaban: Jawaban): Promise<Hasil> {
  const r = await bacaLink(token, "isi");
  if (r.status !== "ok") return { ok: false, galat: [PESAN_LINK[r.status]] };
  if (r.link.sisi !== "pembeli") return { ok: false, galat: [PESAN_LINK.tidak_ada] };
  const h = jawabanKeProfil(bankUntuk(FORM_PEMBELI), jawaban, [...KOLOM_PEMBELI]);
  const baris = barisPembeli(h);
  if (!baris.nama || !baris.perusahaan) h.galat.push("Nama dan nama perusahaan wajib diisi");
  if (h.galat.length) return { ok: false, galat: [...new Set(h.galat)] };
  if (!(await pakaiLink(token))) return { ok: false, galat: [PESAN_LINK.dipakai] };
  const kenal = await kenalanDariToken(token);
  const [ada] = kenal?.pembeliId ? await db.select().from(s.pembeli).where(and(eq(s.pembeli.id, kenal.pembeliId), isNull(s.pembeli.dihapusAt))) : [];
  if (ada) {
    // Dari kartu nama: lengkapi baris yang sudah dibuat. Pembeli yang lebih dulu tercatat hanya diisi bagian kosongnya.
    const { data, izinBagikan, ...kolom } = baris;
    const a = kenal!.lama ? isiYangKosong(ada, kolom) : { isi: kolom, beda: [] };
    const b = kenal!.lama ? isiYangKosong(ada.data, data) : { isi: data, beda: [] };
    await db.update(s.pembeli).set({ ...a.isi, data: { ...ada.data, ...b.isi }, izinBagikan: ada.izinBagikan.length ? ada.izinBagikan : izinBagikan, updatedAt: new Date() }).where(eq(s.pembeli.id, ada.id));
    const usul = await buatSimpulPembeli(ada.id);
    await kabariCoach(`${ada.nama} (${ada.perusahaan}) melengkapi kebutuhan dari kartu nama. ${ringkasKebutuhan({ ...ada.data, ...b.isi })}.${usul ? ` ${usul} usulan penyedia siap dilihat di Simpul, tab Pembeli.` : ""}${catatanBeda([...a.beda, ...b.beda])}`);
    return { ok: true };
  }
  const [dibuat] = await db.insert(s.pembeli).values({ ...baris, sumber: "isi_sendiri" }).returning({ id: s.pembeli.id });
  const usulan = await buatSimpulPembeli(dibuat.id);
  await kabariCoach(`Pembeli baru masuk lewat link: ${baris.nama} (${baris.perusahaan}). ${ringkasKebutuhan(baris.data)}.${usulan ? ` ${usulan} usulan penyedia siap dilihat di Simpul, tab Pembeli.` : ""}`);
  return { ok: true };
}
