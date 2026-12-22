"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { labelChapter } from "./bni";
import { hariIni } from "./format";
import { geserHari } from "./rujukan";
import { catatJejak } from "./jejak";
import { bacaHasil } from "./tahap-peluang";
import { KUNCI_ESAI, MAKS_ISI, SUMBER_UPDATE, pecahJanji } from "./sesi-dasar";

const tglSah = (t: string) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(t));

/** Simpan catatan pertemuan baru, atau ubah yang sudah ada kalau form membawa id sesi. Tanpa AI. */
export async function simpanSesi(profileId: string, sesiId: string | null, form: FormData) {
  await wajibCoach();
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, profileId));
  if (!p) return;
  const t = (k: string, maks: number) => String(form.get(k) ?? "").replace(/\r/g, "").trim().slice(0, maks);
  const luar = form.get("jenis") === "luar";
  const tanggal = tglSah(t("tanggal", 10)) ? t("tanggal", 10) : hariIni();
  const dibahas = t("dibahas", MAKS_ISI);
  const nextStep = t("next", 300) || null;
  const janji = pecahJanji(t("janji", 2000));
  const refMasuk = form.get("refMasuk") === "1", refKeluar = form.get("refKeluar") === "1";
  const hasil = sesiId ? [] : [...form.entries()].flatMap(([k, v]) => { const h = k.startsWith("peluang_") ? bacaHasil(String(v)) : null; return h ? [{ id: k.slice(8), ...h }] : []; });
  const alamat = `/network/${profileId}/sesi`;
  if (!sesiId && !dibahas && !nextStep && !janji.length && !refMasuk && !refKeluar && !hasil.length) redirect(`${alamat}?galat=1${luar ? "&jenis=luar" : ""}`);

  const dalam = Number(form.get("kedalaman"));
  await db.transaction(async (tx) => {
    if (sesiId) {
      const [lama] = await tx.select().from(s.sessions121).where(and(eq(s.sessions121.id, sesiId), eq(s.sessions121.profileId, profileId)));
      if (!lama) return;
      const catatan = Object.fromEntries([
        ...(dibahas ? [["dibahas", dibahas]] : []),
        ...Object.entries(lama.catatan ?? {}).filter(([k, v]) => v && !(KUNCI_ESAI as readonly string[]).includes(k)),
      ]);
      const sumber = luar ? SUMBER_UPDATE : lama.sumber === SUMBER_UPDATE ? "manual" : lama.sumber;
      await tx.update(s.sessions121).set({ tanggal, catatan, nextStep, sumber, updatedAt: new Date() }).where(eq(s.sessions121.id, sesiId));
    } else {
      const d = (p.data ?? {}) as Record<string, unknown>;
      const [baru] = await tx.insert(s.sessions121).values({
        profileId, tanggal, nextStep, sumber: luar ? SUMBER_UPDATE : "manual", chapter: labelChapter(d.chapter, d.region) || null,
        kedalaman: dalam >= 1 && dalam <= 3 ? dalam : p.kedalaman, catatan: dibahas ? { dibahas } : {},
      }).returning({ id: s.sessions121.id });
      const batasIsi = t("batas", 10);
      const batas = tglSah(batasIsi) ? batasIsi : geserHari(hariIni(), 3);
      if (janji.length) await tx.insert(s.janji).values(janji.map((teks) => ({ profileId, sesiId: baru.id, jenis: "janji", teks, batas })));
      const ref = (arah: "masuk" | "keluar") => tx.insert(s.referrals).values({ profileId, tanggal, arah, deskripsi: luar ? "Dicatat dari obrolan di luar 121" : "Dicatat saat 121" });
      // Hasil tawaran ditutup dari catatan yang sama, tidak perlu ditandai lagi di Simpul.
      for (const h of hasil) {
        const [x] = await tx.update(s.peluang).set({ status: h.status, catatan: h.catatan, penjelasan: dibahas.slice(0, 1000) || null, updatedAt: new Date() }).where(and(sql`${s.peluang.id}::text = ${h.id}`, eq(s.peluang.profileId, profileId))).returning();
        if (x) await catatJejak({ profileId, jenis: "peluang", judul: `${h.status === "berhasil" ? "Deal" : "Loss"}: ${x.produk}`, teks: h.catatan, refId: x.id }, tx);
      }
      if (refMasuk) await ref("masuk");
      if (refKeluar) await ref("keluar");
    }
    // updatedAt berubah supaya AI menilai ulang peluang dan bekal dengan catatan terbaru.
    await tx.update(s.profiles).set({ ...(!sesiId && dalam >= 1 && dalam <= 3 ? { kedalaman: dalam } : {}), kenalCoach: true, updatedAt: new Date() }).where(eq(s.profiles.id, profileId));
  });
  revalidatePath("/", "layout");
  redirect(form.get("lanjut") === "jadwal" ? `/121?tab=jadwal&p=${profileId}` : `/network/${profileId}?simpan=1#riwayat`);
}

export async function hapusSesi(profileId: string, sesiId: string) {
  await wajibCoach();
  await db.transaction(async (tx) => {
    await tx.update(s.janji).set({ sesiId: null }).where(eq(s.janji.sesiId, sesiId));
    await tx.delete(s.sessions121).where(and(eq(s.sessions121.id, sesiId), eq(s.sessions121.profileId, profileId)));
  });
  revalidatePath("/", "layout");
  redirect(`/network/${profileId}#riwayat`);
}

/** Next step sudah dikerjakan: hilang dari Tindak lanjut, tetap terbaca di riwayat. */
export async function selesaiLangkah(sesiId: string) {
  await wajibCoach();
  const [x] = await db.select().from(s.sessions121).where(eq(s.sessions121.id, sesiId));
  if (!x?.nextStep) return;
  const selesai = [x.catatan?.selesai, x.nextStep].filter(Boolean).join("; ");
  await db.update(s.sessions121).set({ nextStep: null, catatan: { ...x.catatan, selesai }, updatedAt: new Date() }).where(eq(s.sessions121.id, sesiId));
  await catatJejak({ profileId: x.profileId, jenis: "langkah", judul: `Langkah selesai: ${x.nextStep}` });
  revalidatePath("/121");
  revalidatePath(`/network/${x.profileId}`);
}
