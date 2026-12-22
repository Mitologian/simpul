import "server-only";
import { ATURAN_JEDA_FEE } from "./fitur";
import { desc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bacaJSON, tanya } from "./ai";
import { bacaBrief, bacaPengetahuan, daftarPeluang } from "./peluang";
import { hariIni, tglPanjang } from "./format";

export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** Hari pertemuan chapter BNI Coach (0 Minggu sampai 6 Sabtu), null kalau belum diisi. */
export async function bacaHariBNI(): Promise<number | null> {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "hari_bni"));
  const n = Number(r?.nilai);
  return Number.isInteger(n) && n >= 0 && n <= 6 ? n : null;
}

const teks = (v: unknown, n: number) => (typeof v === "string" ? v : "").replace(/\s+/g, " ").replace(/\u2014/g, ",").trim().slice(0, n);

/** Susun bahan presentasi mingguan BNI: satu permintaan rujukan berbentuk gejala, plus naskah sekitar 60 detik. */
export async function buatBahanBNI(): Promise<{ ok: true; teks: string } | { ok: false; galat: string }> {
  const [brief, ilmu, peluang, lalu] = await Promise.all([
    bacaBrief(), bacaPengetahuan(), daftarPeluang(["baru", "dikejar", "ditawarkan"], 15),
    db.select({ isi: s.chatMessages.isi }).from(s.chatMessages).where(eq(s.chatMessages.jenis, "bni_mingguan")).orderBy(desc(s.chatMessages.createdAt)).limit(4),
  ]);
  const sistem = `Kamu menyiapkan bahan presentasi mingguan BNI (sekitar 60 detik) untuk Coach Dedy Dahlan.
BISNIS COACH
${brief.teks}

PENGETAHUAN BISNIS
${ilmu.teks}

Prinsip: ajari anggota chapter mengenali GEJALA atau PERISTIWA PEMICU, bukan kategori ("kalau ada yang butuh training"). Satu minggu satu fokus, satu produk, satu cerita. Spesifik siapa yang dicari (jabatan, jenis usaha, situasi). Tanpa klaim "terbaik", tanpa harga, tanpa mengarang angka atau nama klien; kalau butuh cerita, tulis [cerita klien: ...] sebagai tempat Coach mengisi sendiri.
Balas JSON: {"fokus":"satu frasa","gejala":["2-3 kalimat yang biasa diucapkan calon pembeli, dalam tanda kutip"],"permintaan":"satu kalimat permintaan rujukan yang spesifik","naskah":"naskah 120-150 kata, gaya bicara Coach, sapa 'teman-teman'","dua_belas_kata":"pembuka maksimal 12 kata yang bikin penasaran"}
Bahasa Indonesia, tanpa em dash.${ATURAN_JEDA_FEE}`;
  const isi = [
    `Hari ini ${tglPanjang(new Date())}. Pertimbangkan musim (akhir atau awal tahun: raker, kick off, budget training; pertengahan tahun: pendaftaran kuliah).`,
    `Peluang yang sedang terbuka di network Coach (pakai untuk memilih fokus yang relevan, jangan sebut nama orang):\n${peluang.map(({ x, p }) => `- ${x.produk} untuk ${p.industri ?? p.bisnis}: ${x.alasan}`).join("\n") || "- belum ada"}`,
    `Fokus minggu-minggu lalu (jangan diulang):\n${lalu.map((x) => `- ${x.isi.split("\n")[0]}`).join("\n") || "- belum ada"}`,
  ].join("\n\n");
  try {
    const j = await tanya({ sistem, riwayat: [{ peran: "coach", isi: `${isi}\n\nBalas dengan JSON saja.` }], json: true });
    if (!j) return { ok: false, galat: "Asisten AI belum aktif." };
    const o = (bacaJSON(j.teks) ?? {}) as Record<string, unknown>;
    const gejala = (Array.isArray(o.gejala) ? o.gejala : []).map((x) => teks(x, 160)).filter(Boolean).slice(0, 3);
    const naskah = teks(o.naskah, 1400);
    if (!naskah) return { ok: false, galat: "AI belum bisa menyusun bahan. Coba lagi." };
    const hasil = [
      `Bahan presentasi BNI minggu ini: ${teks(o.fokus, 80) || "fokus mingguan"}`,
      teks(o.dua_belas_kata, 120) ? `Pembuka: ${teks(o.dua_belas_kata, 120)}` : "",
      gejala.length ? `Gejala yang diajarkan ke chapter:\n${gejala.map((g) => `- ${g}`).join("\n")}` : "",
      teks(o.permintaan, 300) ? `Permintaan: ${teks(o.permintaan, 300)}` : "",
      `Naskah:\n${naskah}`,
    ].filter(Boolean).join("\n\n");
    await db.insert(s.chatMessages).values({ peran: "asisten", isi: hasil, jenis: "bni_mingguan" });
    return { ok: true, teks: hasil };
  } catch (e) {
    console.error("bni mingguan", e);
    return { ok: false, galat: "AI gagal menjawab. Coba lagi nanti." };
  }
}

/** Dipanggil laporan pagi: sehari sebelum pertemuan BNI, sekali per minggu. */
export async function bahanBNIJikaWaktunya() {
  const hari = await bacaHariBNI();
  if (hari === null) return false;
  const besok = new Date(`${hariIni()}T12:00:00+07:00`);
  besok.setDate(besok.getDate() + 1);
  if (besok.getDay() !== hari) return false;
  const [akhir] = await db.select({ t: s.chatMessages.createdAt }).from(s.chatMessages).where(eq(s.chatMessages.jenis, "bni_mingguan")).orderBy(desc(s.chatMessages.createdAt)).limit(1);
  if (akhir && Date.now() - akhir.t.getTime() < 5 * 864e5) return false;
  return (await buatBahanBNI()).ok;
}
