"use server";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { bacaJSON, tanya } from "./ai";
import { KOSONG, promptEkstrak, rapikanCatat, type HasilCatat } from "./catat";
import { hariIni } from "./format";
import { KOLOM_INTI } from "./data";
import { buatLink } from "./link";

/** AI mengisi kolom dari transkrip. Tanpa kunci AI, kembalikan form kosong. */
export async function ekstrakCatatan(profileId: string, transkrip: string): Promise<{ hasil: HasilCatat; galat?: string }> {
  await wajibCoach();
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, profileId));
  if (!p) return { hasil: KOSONG, galat: "Profil tidak ditemukan" };
  const t = transkrip.trim().slice(0, 120_000);
  if (!t) return { hasil: KOSONG };
  try {
    const j = await tanya({ sistem: promptEkstrak(p.nama, p.bisnis), riwayat: [{ peran: "coach", isi: `Transkrip:\n${t}\n\nBalas dengan JSON saja.` }], json: true });
    if (!j) return { hasil: KOSONG, galat: "Asisten AI belum aktif. Isi kolom secara manual." };
    return { hasil: rapikanCatat(bacaJSON(j.teks)) };
  } catch (e) {
    console.error("ekstrak", e);
    return { hasil: KOSONG, galat: "AI gagal membaca transkrip. Isi kolom secara manual, transkrip tetap tersimpan." };
  }
}

export type SimpanCatat = HasilCatat & {
  profileId: string;
  sumber: "brief" | "rekam" | "zoom" | "manual";
  transkrip: string;
  refMasuk: boolean;
  refKeluar: boolean;
  /** "dua": setelah simpan, buat link untuk kolom yang masih kosong. "jadwal": lanjut ke jadwal. */
  lanjut: "" | "dua" | "jadwal";
};

export async function simpanCatatan(d: SimpanCatat): Promise<{ ok: true; ke: string } | { ok: false; galat: string }> {
  await wajibCoach();
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, d.profileId));
  if (!p) return { ok: false, galat: "Profil tidak ditemukan" };
  const bersih = rapikanCatat({ profil: d.profil, sesi: d.sesi, siapa_dikenal: d.siapaDikenal, cocok_jadi_klien: d.cocokJadiKlien, next_step: d.nextStep, ragu: d.ragu });
  const sumber = ["brief", "rekam", "zoom", "manual"].includes(d.sumber) ? d.sumber : "manual";
  const tanggal = hariIni();
  const asal = Object.fromEntries(Object.keys(bersih.profil).map((k) => [k, "121"]));

  await db.transaction(async (tx) => {
    await tx.insert(s.sessions121).values({
      profileId: p.id,
      tanggal,
      chapter: String((p.data as Record<string, unknown>)?.chapter ?? "") || null,
      kedalaman: Math.max(1, p.kedalaman),
      catatan: bersih.sesi,
      siapaDikenal: bersih.siapaDikenal || null,
      cocokJadiKlien: bersih.cocokJadiKlien || null,
      nextStep: bersih.nextStep || null,
      sumber,
      transkrip: d.transkrip.trim().slice(0, 200_000) || null,
    });
    await tx.update(s.profiles).set({
      ...bersih.profil,
      kenalCoach: true,
      kedalaman: Math.max(1, p.kedalaman),
      asalKolom: { ...p.asalKolom, ...asal },
      ragu: [...new Set([...p.ragu.filter((k) => !(k in bersih.profil)), ...bersih.ragu.filter((k) => k in bersih.profil)])],
      updatedAt: new Date(),
    }).where(eq(s.profiles.id, p.id));
    const ref = (arah: "masuk" | "keluar") => tx.insert(s.referrals).values({ profileId: p.id, tanggal, arah, deskripsi: "Dicatat saat 121" });
    if (d.refMasuk) await ref("masuk");
    if (d.refKeluar) await ref("keluar");
  });

  if (d.lanjut === "jadwal") return { ok: true, ke: `/121?tab=jadwal&p=${p.id}` };
  if (d.lanjut === "dua") {
    const baru = { ...p, ...bersih.profil } as typeof p;
    const kolom = KOLOM_INTI.filter(([k]) => !baru[k]).map(([k]) => String(k));
    if (kolom.length) {
      const token = await buatLink({ jenis: "isi", profileId: p.id, kolom });
      return { ok: true, ke: `/catat?p=${p.id}&cara=dia&t=${token}&simpan=1` };
    }
  }
  return { ok: true, ke: `/network/${p.id}?simpan=1` };
}
