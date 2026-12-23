"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, desc, gt, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { jawabAsisten, jawabTanpaAI } from "./asisten";
import { MAKS_HURUF } from "./baca-file";
import { sql } from "drizzle-orm";
import { bacaJSON, tanya } from "./ai";
import { chatMulai } from "./data";
import { ekstrakCatatan, simpanCatatan } from "./aksi-catat";
import { cariChapter, namaChapter } from "./bni";
import { catatChapter, daftarBni } from "./bni-server";

/** Isi pesan untuk model. Hanya file terbaru yang dikirim utuh, supaya hemat token. */
function isiUntukAI(m: { isi: string; lampiran: { nama: string; teks: string } | null }, utuh: boolean) {
  if (!m.lampiran) return m.isi;
  return utuh
    ? `${m.isi}\n\n[Lampiran file: ${m.lampiran.nama}]\n${m.lampiran.teks}\n[Akhir lampiran]`
    : `${m.isi}\n\n[Lampiran file ${m.lampiran.nama} sudah dibahas sebelumnya]`;
}

/** Simpan pertanyaan Coach (bisa dengan lampiran file), minta jawaban asisten dengan riwayat singkat. */
export async function kirimPesan(form: FormData) {
  await wajibCoach();
  const nama = String(form.get("lampiranNama") ?? "").trim().slice(0, 200);
  const teks = String(form.get("lampiranTeks") ?? "").replace(/\r\n/g, "\n").trim().slice(0, MAKS_HURUF);
  const lampiran = nama && teks ? { nama, teks } : null;
  const isi = String(form.get("isi") ?? "").trim().slice(0, 4000) || (lampiran ? "Tolong analisa file ini." : "");
  if (!isi) return;
  await db.insert(s.chatMessages).values({ peran: "coach", isi, lampiran });
  const cepat = lampiran ? null : await jawabTanpaAI(isi);
  if (cepat) {
    await db.insert(s.chatMessages).values({ peran: "asisten", isi: cepat });
    revalidatePath("/");
    return;
  }
  // "Chat baru" juga memulai ingatan baru, supaya jawaban tidak terbawa topik lama dan hemat token.
  const mulai = new Date((await chatMulai()) ?? 0);
  const riwayat = (
    await db.select().from(s.chatMessages).where(and(inArray(s.chatMessages.jenis, ["chat", "laporan_pagi"]), gt(s.chatMessages.createdAt, mulai))).orderBy(desc(s.chatMessages.createdAt)).limit(10)
  ).reverse();
  // Riwayat harus dimulai dari pesan Coach.
  while (riwayat.length && riwayat[0].peran !== "coach") riwayat.shift();
  const terakhirBerfile = riwayat.findLastIndex((m) => m.lampiran);
  const jawab =
    (await jawabAsisten(riwayat.map((m, i) => ({ peran: m.peran === "coach" ? "coach" : "asisten", isi: isiUntukAI(m, i === terakhirBerfile) })))) ??
    "Asisten AI aktif setelah kunci DeepSeek dipasang di pengaturan Cloudflare.";
  await db.insert(s.chatMessages).values({ peran: "asisten", isi: jawab });
  revalidatePath("/");
}

/** Kosongkan layar chat. Pesan lama tetap tersimpan dan bisa dibuka lagi. */
export async function chatBaru() {
  await wajibCoach();
  const nilai = new Date().toISOString();
  await db.insert(s.settings).values({ kunci: "chat_mulai", nilai }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai, updatedAt: new Date() } });
  revalidatePath("/");
  redirect("/?tab=chat");
}

const rapi = (v: unknown, maks = 160) => (typeof v === "string" ? v : "").replace(/\s+/g, " ").trim().slice(0, maks);

/** Simpan file hasil 121 (catatan, profil, transkrip) langsung jadi profil Network dan sesi 121. */
export async function simpanFile121(form: FormData) {
  await wajibCoach();
  const nama = String(form.get("lampiranNama") ?? "").trim().slice(0, 200);
  const teks = String(form.get("lampiranTeks") ?? "").replace(/\r\n/g, "\n").trim().slice(0, MAKS_HURUF);
  const petunjuk = String(form.get("isi") ?? "").trim().slice(0, 300);
  if (!teks) return;
  await db.insert(s.chatMessages).values({ peran: "coach", isi: `Simpan sebagai 121: ${nama}${petunjuk ? ` (${petunjuk})` : ""}` });
  const balas = async (isi: string) => { await db.insert(s.chatMessages).values({ peran: "asisten", isi }); revalidatePath("/"); };
  try {
    const id = await tanya({
      sistem: "Dari dokumen hasil 121 ini, ambil identitas lawan bicara Coach (bukan Coach Dedy Dahlan). Balas JSON saja: {\"nama\":\"\",\"bisnis\":\"\",\"bni\":true|false,\"chapter\":\"nama chapter BNI tanpa kata BNI, kosong kalau tidak ada\"}. Kosongkan yang tidak disebut.",
      riwayat: [{ peran: "coach", isi: `${petunjuk ? `Petunjuk Coach: ${petunjuk}\n\n` : ""}Dokumen:\n${teks.slice(0, 4000)}` }],
      json: true,
    });
    if (!id) return balas("Asisten AI belum aktif, jadi file belum bisa dirapikan. Catat lewat menu Catat 121.");
    const o = bacaJSON(id.teks) as Record<string, unknown>;
    const namaOrang = rapi(o.nama, 120) || petunjuk;
    if (!namaOrang) return balas("Saya tidak menemukan nama orangnya di file. Tulis namanya di kolom pesan lalu coba lagi.");
    const bisnis = rapi(o.bisnis);
    const bni = o.bni === true && Boolean(rapi(o.chapter));
    const ketik = bni ? namaChapter(rapi(o.chapter, 60)) : "";
    const kenal = ketik ? cariChapter(await daftarBni(), ketik) : null;
    const chapter = kenal?.[0] ?? ketik;
    const region = kenal?.[1] ?? "";
    if (chapter) await catatChapter(chapter, region);

    let [p] = await db.select({ id: s.profiles.id, nama: s.profiles.nama }).from(s.profiles).where(sql`lower(${s.profiles.nama}) = ${namaOrang.toLowerCase()}`).limit(1);
    const baru = !p;
    if (!p) {
      [p] = await db.insert(s.profiles).values({
        nama: namaOrang, bisnis: bisnis || "-", kenalCoach: true, kedalaman: 1,
        data: { bni, ...(chapter ? { chapter } : {}), ...(region ? { region } : {}) },
      }).returning({ id: s.profiles.id, nama: s.profiles.nama });
    }
    const { hasil, galat } = await ekstrakCatatan(p.id, teks);
    if (galat) return balas(`Profil ${p.nama} ${baru ? "dibuat" : "sudah ada"}, tapi isinya belum terisi. ${galat}`);
    const r = await simpanCatatan({ ...hasil, profileId: p.id, sumber: "brief", transkrip: teks, refMasuk: false, refKeluar: false, lanjut: "" });
    revalidatePath("/", "layout");
    if (!r.ok) return balas(`Gagal menyimpan: ${r.galat}`);
    const kolom = Object.keys(hasil.profil).length;
    await db.insert(s.chatMessages).values({
      peran: "asisten",
      isi: `Tersimpan. ${baru ? "Profil baru" : "Profil lama diperbarui"}: ${p.nama}${bisnis ? `, ${bisnis}` : ""}${chapter ? `, BNI ${chapter}` : ""}. ${kolom} kolom profil terisi dan 1 sesi 121 tercatat hari ini.${hasil.nextStep ? ` Next step: ${hasil.nextStep}.` : ""}${hasil.ragu.length ? ` Perlu dicek: ${hasil.ragu.join(", ")}.` : ""} Buka di Network untuk melengkapi atau mengoreksi.`,
    });
    revalidatePath("/");
  } catch (e) {
    console.error("simpanFile121", e);
    await balas("Gagal membaca file. Coba lagi, atau catat lewat menu Catat 121.");
  }
}
