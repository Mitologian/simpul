"use server";
/**
 * Aksi halaman publik (tanpa login): isi profil sendiri dan opt-in perkenalan.
 * Keamanan bergantung pada token: acak 128 bit, sekali pakai, berlaku 7 hari.
 * Tanpa revalidatePath: halaman Coach selalu dirender per permintaan, dan halaman
 * publik harus tetap menampilkan ucapan terima kasih setelah link terpakai.
 */
import { and, eq, isNull } from "drizzle-orm";
import { catatJejak, jejakSimpul } from "./jejak";
import { db, schema as s } from "@/db";
import { bacaLink, bankIsian } from "./bank";
import { KOLOM_KONTAK, bankUntuk, jawabanKeProfil, type Jawaban } from "./form";
import { FORM_PEMBELI, KOLOM_PEMBELI, barisPembeli, ringkasKebutuhan } from "./pembeli-dasar";
import { cariChapter, namaChapter } from "./bni";
import { catatChapter, daftarBni } from "./bni-server";
import { buatLink } from "./link";
import { ALASAN_OPTIN } from "./optin";
import { kenalanDariToken } from "./kartu";
import { isiYangKosong } from "./kartu-dasar";
import { buatSimpulPembeli } from "./simpul-pembeli";

type Hasil = { ok: true } | { ok: false; galat: string[] };

const PESAN_LINK = {
  tidak_ada: "Link tidak dikenal.",
  dipakai: "Link ini sudah dipakai. Terima kasih!",
  kedaluwarsa: "Link ini sudah kedaluwarsa. Minta link baru ke Coach.",
} as const;

const depan = (n: string) => n.trim().split(/\s+/)[0];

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
    // Link BNI: tandai member, chapter dengan ejaan resmi, region dari daftar chapter.
    const ketik = namaChapter(String(h.data.chapter ?? ""));
    const kenal = ketik ? cariChapter(await daftarBni(), ketik) : null;
    const chapter = kenal?.[0] ?? ketik;
    const regionPilih = typeof jawaban.region === "string" ? jawaban.region.replace(/\s+/g, " ").trim().slice(0, 60) : "";
    h.data = { ...h.data, bni: true, ...(chapter ? { chapter } : {}), ...(kenal?.[1] ? { region: kenal[1] } : regionPilih ? { region: regionPilih } : {}) };
    if (chapter) await catatChapter(chapter, kenal?.[1] ?? regionPilih);
  }

  const asal = Object.fromEntries([...Object.keys(h.profil), ...Object.keys(h.data)].map((k) => [k, "isi_sendiri"]));
  const jumlah = Object.keys(asal).length;
  const kenal = prof || l.sisi ? null : await kenalanDariToken(token);
  const [lama] = kenal?.profileId ? await db.select().from(s.profiles).where(and(eq(s.profiles.id, kenal.profileId), isNull(s.profiles.dihapusAt))) : [];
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
    const baru = [...Object.keys(a.isi), ...Object.keys(b.isi)];
    await db.update(s.profiles).set({
      ...a.isi, data: { ...lama.data, ...b.isi }, asalKolom: { ...lama.asalKolom, ...Object.fromEntries(baru.map((k) => [k, "isi_sendiri"])) },
      izinBagikan: lama.izinBagikan.length ? lama.izinBagikan : h.izinBagikan ?? [], updatedAt: new Date(),
    }).where(eq(s.profiles.id, lama.id));
    await catatJejak({ profileId: lama.id, jenis: "profil", judul: "Mengisi data dari kartu nama", teks: `${baru.length} isian baru` });
    await kabariCoach(`${lama.nama} mengisi profil dari kartu nama: ${baru.length} isian baru tersimpan.${catatanBeda([...a.beda, ...b.beda])}`);
  } else {
    const { nama, bisnis, ...lain } = h.profil;
    await db.insert(s.profiles).values({ nama, bisnis, ...lain, data: h.data, asalKolom: asal, izinBagikan: h.izinBagikan ?? [], sumber: "isi_sendiri", kenalCoach: true, kedalaman: 1 });
    await kabariCoach(`Profil baru masuk lewat ${l.sisi === "bni" ? "link BNI" : "link"}: ${nama} (${bisnis})${h.data.chapter ? `, BNI ${h.data.chapter}` : ""}.`);
  }
  return { ok: true };
}

/**
 * Jawaban opt-in. Pembeli (sisi b) dulu. Kalau pembeli mau, link untuk klien Coach
 * (sisi a) dibuat dan Coach dikabari. Kalau keduanya mau, simpul siap dibuatkan grup.
 */
export async function jawabOptin(token: string, jawab: "mau" | "tidak", alasan: string[] = []): Promise<Hasil> {
  if (jawab !== "mau" && jawab !== "tidak") return { ok: false, galat: ["Jawaban tidak dikenal."] };
  const r = await bacaLink(token, "optin");
  if (r.status !== "ok") return { ok: false, galat: [PESAN_LINK[r.status]] };
  const l = r.link;
  if (!l.matchId || (l.sisi !== "a" && l.sisi !== "b")) return { ok: false, galat: [PESAN_LINK.tidak_ada] };
  const [m] = await db.select().from(s.matches).where(eq(s.matches.id, l.matchId));
  if (!m || ["dilewati", "gagal"].includes(m.status)) return { ok: false, galat: ["Perkenalan ini sudah ditutup Coach."] };
  if (l.sisi === "a" && m.jawabB !== "mau") return { ok: false, galat: ["Perkenalan ini belum dibuka."] };
  if (!(await pakaiLink(token))) return { ok: false, galat: [PESAN_LINK.dipakai] };

  const alasanBersih = alasan.filter((x) => ALASAN_OPTIN.includes(x)).join(", ") || null;
  const [a] = await db.select().from(s.profiles).where(eq(s.profiles.id, m.aId));
  const [b] = await db.select().from(s.profiles).where(eq(s.profiles.id, m.bId));
  const kini = new Date();

  if (l.sisi === "b") {
    if (jawab === "mau") {
      await db.update(s.matches).set({ jawabB: "mau", updatedAt: kini }).where(eq(s.matches.id, m.id));
      const adaA = (await db.select().from(s.links).where(and(eq(s.links.matchId, m.id), eq(s.links.sisi, "a")))).length > 0;
      if (!adaA) await buatLink({ jenis: "optin", matchId: m.id, sisi: "a" });
      await kabariCoach(`${b.nama} mau kenalan dengan ${a.nama}. Japri untuk ${depan(a.nama)} sudah siap dikirim dari halaman Simpul.`);
    } else {
      await db.update(s.matches).set({ jawabB: "tidak", alasanB: alasanBersih, status: "dilewati", alasanLewati: `Pembeli lewati: ${alasanBersih ?? "tanpa alasan"}`, updatedAt: kini }).where(eq(s.matches.id, m.id));
      await kabariCoach(`${b.nama} melewati perkenalan dengan ${a.nama}${alasanBersih ? ` (${alasanBersih})` : ""}.`);
    }
  } else if (jawab === "mau") {
    await db.update(s.matches).set({ jawabA: "mau", status: "grup", updatedAt: kini }).where(eq(s.matches.id, m.id));
    await kabariCoach(`${a.nama} dan ${b.nama} sama-sama mau kenalan. Saatnya buat grup WhatsApp bertiga.`);
  } else {
    await db.update(s.matches).set({ jawabA: "tidak", alasanA: alasanBersih, status: "dilewati", alasanLewati: `Klien lewati: ${alasanBersih ?? "tanpa alasan"}`, updatedAt: kini }).where(eq(s.matches.id, m.id));
    await kabariCoach(`${a.nama} melewati perkenalan dengan ${b.nama}${alasanBersih ? ` (${alasanBersih})` : ""}.`);
  }
  await jejakSimpul(m.id, (n, x) => (x === l.sisi ? (jawab === "mau" ? `Mau kenalan dengan ${n}` : `Belum mau kenalan dengan ${n}`) : jawab === "mau" ? `${n} mau kenalan dengannya` : `${n} belum mau kenalan`), alasanBersih);
  return { ok: true };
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
