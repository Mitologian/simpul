"use server";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { bacaJSON, tanya } from "./ai";
import { bacaBesaranFee, DALAM_OPSI, KOSONG, TANYA_121, janjiDari, promptEkstrak, rapikanCatat, type HasilCatat } from "./catat";
import { bankPertanyaan, opsiTambahan } from "./bank";
import { bankUntuk, daftarPertanyaan, jawabanKeProfil, pakaiTambahan, type Jawaban } from "./form";
import { hariIni } from "./format";
import { labelChapter } from "./bni";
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
  /** Jawaban opsi yang tidak punya kolom profil sendiri (fokus, pemutus, dll). */
  data?: Record<string, unknown>;
  /** 1 kenal, 2 paham, 3 referral. */
  kedalaman?: number;
};

export async function simpanCatatan(d: SimpanCatat): Promise<{ ok: true; ke: string } | { ok: false; galat: string }> {
  await wajibCoach();
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, d.profileId));
  if (!p) return { ok: false, galat: "Profil tidak ditemukan" };
  const bersih = rapikanCatat({ profil: d.profil, sesi: d.sesi, siapa_dikenal: d.siapaDikenal, cocok_jadi_klien: d.cocokJadiKlien, next_step: d.nextStep, masalah: d.masalah, minat: d.minat, janji: d.janji, gantung: d.gantung, ragu: d.ragu });
  if (bersih.masalah) bersih.sesi.masalah = bersih.masalah;
  if (bersih.minat) bersih.sesi.minat = bersih.minat;
  const dataBaru: Record<string, unknown> = { ...(d.data ?? {}) };
  if (bersih.masalah) dataBaru.masalah = bersih.masalah;
  if (bersih.minat) dataBaru.minat = bersih.minat;
  const sumber = ["brief", "rekam", "zoom", "manual"].includes(d.sumber) ? d.sumber : "manual";
  const tanggal = hariIni();
  const dalam = d.kedalaman && d.kedalaman >= 1 && d.kedalaman <= 3 ? Math.round(d.kedalaman) : Math.max(1, p.kedalaman);
  const asal = Object.fromEntries(Object.keys(bersih.profil).map((k) => [k, "121"]));

  await db.transaction(async (tx) => {
    const [sesiBaru] = await tx.insert(s.sessions121).values({
      profileId: p.id,
      tanggal,
      chapter: labelChapter((p.data as Record<string, unknown>)?.chapter, (p.data as Record<string, unknown>)?.region) || null,
      kedalaman: dalam,
      catatan: bersih.sesi,
      siapaDikenal: bersih.siapaDikenal || null,
      cocokJadiKlien: bersih.cocokJadiKlien || null,
      nextStep: bersih.nextStep || null,
      sumber,
      transkrip: d.transkrip.trim().slice(0, 200_000) || null,
    }).returning({ id: s.sessions121.id });
    const jj = janjiDari(bersih, tanggal);
    if (jj.length) await tx.insert(s.janji).values(jj.map((x) => ({ ...x, profileId: p.id, sesiId: sesiBaru.id })));
    await tx.update(s.profiles).set({
      ...bersih.profil,
      kenalCoach: true,
      kedalaman: dalam,
      ...(Object.keys(dataBaru).length ? { data: { ...p.data, ...dataBaru } } : {}),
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

/** Pertanyaan pilihan untuk Catat 121: profil yang masih kosong, lalu bagian Coach. */
export async function bankCatat121(profileId: string) {
  await wajibCoach();
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, profileId));
  if (!p) return [];
  return bankProfil121(p);
}

async function bankProfil121(p: typeof s.profiles.$inferSelect) {
  const kolom = KOLOM_INTI.filter(([k]) => !p[k]).map(([k]) => String(k));
  const profil = bankUntuk(await bankPertanyaan(), { klien: p.klien, kolom, dataAda: Object.keys(p.data ?? {}) }).filter((q) => q.tipe !== "izin" && q.tipe !== "kontak");
  // Ditanyakan ke Coach, jadi "Anda" menjadi "dia".
  return [...profil.map((q) => ({ ...q, teks: q.teks.replace(/^Anda\b/, "Dia").replace(/\bAnda\b/g, "dia") })), ...pakaiTambahan(TANYA_121, await opsiTambahan())];
}

const daftar = (v: unknown) => (Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : []);

/** Simpan Catat 121 versi pilihan. Catatan bebas dirapikan AI ke kolom yang belum terisi pilihan. */
export async function simpanOpsi121(profileId: string, jawaban: Jawaban): Promise<{ ok: true; ke: string } | { ok: false; galat: string }> {
  await wajibCoach();
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, profileId));
  if (!p) return { ok: false, galat: "Profil tidak ditemukan" };
  const bank = await bankProfil121(p);
  const tampil = daftarPertanyaan(bank, jawaban);
  const sah = (k: string) => tampil.find((q) => q.kunci === k);
  const pilih = (k: string) => (sah(k) ? [...new Set(daftar(jawaban[k]).map((x) => x.replace(/\s+/g, " ").trim().slice(0, 80)).filter(Boolean))] : []);

  const h = jawabanKeProfil(bank.filter((q) => !q.kunci.startsWith("c_")), jawaban, []);
  const sesi: Record<string, string> = {};
  const good = daftar(h.data.good), bad = daftar(h.data.bad);
  if (good.length) sesi.good = good.join(", ");
  if (bad.length) sesi.bad = bad.join(", ");
  if (h.profil.mitraSearah) sesi.sphere = h.profil.mitraSearah;
  const ref = pilih("c_ref");
  const dalam = DALAM_OPSI.indexOf(pilih("c_dalam")[0] ?? "") + 1;
  const cocok = ({ Ya: "ya", Mungkin: "mungkin", Tidak: "tidak" } as const)[pilih("c_cocok")[0] as "Ya"] ?? "";
  const next = pilih("c_next")[0] ?? "";
  const feeIsi = (jawaban.c_fee && typeof jawaban.c_fee === "object" && !Array.isArray(jawaban.c_fee) ? jawaban.c_fee : null) as Record<string, unknown> | null;
  const besaran = feeIsi?.ada ? bacaBesaranFee(String(feeIsi.nilai ?? "")) : null;
  const komisi = feeIsi ? { ada: feeIsi.ada ? "Ada" : "Tidak ada", ...(besaran ?? {}) } : null;
  if (komisi) h.data.komisi = komisi;
  const layak = pilih("c_layak")[0];
  if (layak === "Ya" || layak === "Tidak") h.data.layak = layak;
  const catatan = String(jawaban.c_catatan ?? "").trim().slice(0, 20_000);
  const masalah = pilih("c_masalah").join(", ");
  const janjiPilih = pilih("c_janji");
  const minat = sah("c_minat") ? String(jawaban.c_minat ?? "").replace(/\s+/g, " ").trim().slice(0, 300) : "";

  let ai: HasilCatat = KOSONG;
  // Catatan pendek disimpan apa adanya tanpa AI, supaya hemat token.
  if (catatan.length < 80) { if (catatan) sesi.notes = catatan; }
  else {
    const r = await ekstrakCatatan(p.id, catatan);
    ai = r.hasil;
    if (!Object.keys(ai.sesi).length && !Object.keys(ai.profil).length) sesi.notes = catatan.slice(0, 600);
  }
  const ambilAI = <T extends Record<string, string>>(dari: T, ke: Record<string, string>) => { for (const [k, v] of Object.entries(dari)) if (!ke[k]) ke[k] = v; };
  const profil = { ...h.profil };
  ambilAI(ai.profil, profil);
  ambilAI(ai.sesi, sesi);

  return simpanCatatan({
    profil, sesi, ragu: ai.ragu.filter((k) => !(k in h.profil)),
    siapaDikenal: ai.siapaDikenal,
    cocokJadiKlien: cocok || ai.cocokJadiKlien,
    nextStep: next && next !== "Belum ada" ? next : ai.nextStep,
    masalah: [masalah, ai.masalah].filter(Boolean).join(". "),
    minat: minat || ai.minat,
    janji: [...janjiPilih, ...ai.janji],
    gantung: ai.gantung && !next,
    profileId: p.id, sumber: "manual", transkrip: catatan,
    refMasuk: ref.includes("Dia pernah kasih saya referral"),
    refKeluar: ref.includes("Saya pernah kasih dia referral"),
    lanjut: next === "Jadwalkan 121 lagi" ? "jadwal" : next === "Kirim link isi sendiri" ? "dua" : "",
    data: h.data,
    kedalaman: dalam || undefined,
  });
}

/** Coach menambah opsi jawaban sendiri ke daftar, supaya muncul lagi di form berikutnya. */
export async function tambahOpsi(kunci: string, nilai: string, induk?: string) {
  await wajibCoach();
  const v = nilai.replace(/\s+/g, " ").trim().slice(0, 80);
  const k = kunci.replace(/[^a-z0-9_]/gi, "").slice(0, 40) + (induk ? `::${induk.trim().slice(0, 80)}` : "");
  if (!v || !kunci) return;
  const t = await opsiTambahan();
  if (t[k]?.some((x) => x.toLowerCase() === v.toLowerCase())) return;
  const nilaiBaru = { ...t, [k]: [...(t[k] ?? []), v] };
  await db.insert(s.settings).values({ kunci: "opsi_tambahan", nilai: nilaiBaru })
    .onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: nilaiBaru, updatedAt: new Date() } });
}
