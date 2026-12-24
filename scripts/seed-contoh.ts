/**
 * Data contoh untuk pengembangan lokal. JANGAN dijalankan ke database produksi.
 * Pakai: npm run db:contoh
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "../src/db/schema";

const url = process.env.DATABASE_URL ?? "";
if (!/localhost|127\.0\.0\.1/.test(url)) {
  console.error("Hanya untuk database lokal. DATABASE_URL bukan localhost.");
  process.exit(1);
}
const sql = postgres(url, { prepare: false, max_pipeline: 1 });
const db = drizzle(sql);

type P = typeof s.profiles.$inferInsert & { k: string };
const P: P[] = [
  { k: "p1", nama: "Hendra Wijaya", bisnis: "Lumina Lighting", industri: "Interior & properti", subIndustri: "Pencahayaan", wa: "0812-5550-1001", produk: "Lampu dekoratif dan sistem pencahayaan proyek komersial", pembeliIdeal: "Kafe, hotel, kontraktor interior", wilayah: "Jabodetabek", nilaiTransaksi: "Rp 50jt sampai 500jt", kenalCoach: true, klien: true, kedalaman: 3, mitraSearah: "Interior designer, kontraktor, arsitek", b2: "B2B" },
  { k: "p2", nama: "Sari Kusuma", bisnis: "Ruang Rupa Studio", industri: "Interior & properti", subIndustri: "Desain interior", wa: "0812-5550-1002", produk: "Desain interior kafe dan restoran", pembeliIdeal: "Pemilik F&B, developer ruko", wilayah: "Jakarta, Tangerang", nilaiTransaksi: "Rp 80jt sampai 400jt", sedangMencari: "Supplier lampu custom", kenalCoach: true, kedalaman: 2, sumber: "isi_sendiri" },
  { k: "p3", nama: "Budi Santoso", bisnis: "Rasa Nusantara Group", industri: "F&B", subIndustri: "Jaringan restoran", wa: "0812-5550-1003", produk: "18 gerai restoran keluarga", wilayah: "Jawa Barat", sedangMencari: "Karyawan", kenalCoach: true, kedalaman: 2 },
  { k: "p4", nama: "Maya Anggraini", bisnis: "Talenta HR", industri: "SDM & pengembangan", subIndustri: "Software HRIS", wa: "0812-5550-1004", produk: "HRIS dan payroll untuk 100 sampai 2.000 karyawan", pembeliIdeal: "Direktur HR, CFO multi-cabang", kenalCoach: true, klien: true, kedalaman: 3 },
  { k: "p5", nama: "Rizal Pratama", bisnis: "Kanvas Custom Art", industri: "Kreatif", subIndustri: "Seni custom", wa: "0812-5550-1005", produk: "Mural dan karya seni custom", kenalCoach: true, kedalaman: 1 },
  { k: "p6", nama: "Dewi Lestari", bisnis: "Prima Training", industri: "SDM & pengembangan", subIndustri: "Training leadership", wa: "0812-5550-1006", kenalCoach: true, kedalaman: 2 },
  { k: "p7", nama: "Andi Gunawan", bisnis: "Bangun Karya", industri: "Interior & properti", subIndustri: "Kontraktor interior", wa: "0812-5550-1007", produk: "Fit-out kafe, kantor, dan ritel", kenalCoach: true, kedalaman: 1 },
  { k: "p8", nama: "Kopi Senja (pemilik belum diketahui)", bisnis: "Kopi Senja", industri: "F&B", subIndustri: "Jaringan kafe", produk: "Kafe specialty, 30 gerai", kenalCoach: false, sumber: "riset", sumberUrl: "https://contoh.id/berita" },
  { k: "p9", nama: "Fajar Nugroho", bisnis: "Logistik Kilat", industri: "Logistik", subIndustri: "Last mile", wa: "0812-5550-1009", kenalCoach: true, kedalaman: 1 },
  { k: "p10", nama: "Lina Hartono", bisnis: "Hotel Asri Bandung", industri: "Hospitality", subIndustri: "Hotel butik", wa: "0812-5550-1010", kenalCoach: true, kedalaman: 1 },
  { k: "p11", nama: "Tommy Halim", bisnis: "Halim & Rekan", industri: "Keuangan & legal", subIndustri: "Notaris", wa: "0812-5550-1011", kenalCoach: true, kedalaman: 2 },
  { k: "p12", nama: "Indra Saputra", bisnis: "Gerak Digital", industri: "Pemasaran & kreatif", subIndustri: "Agensi digital", wa: "0812-5550-1012", kenalCoach: true, kedalaman: 1 },
];

async function main() {
  await sql`truncate links, matches, referrals, schedules, sessions_121, clients, chat_messages, profiles cascade`;
  const id: Record<string, string> = {};
  for (const { k, ...p } of P) {
    const [r] = await db.insert(s.profiles).values(p).returning({ id: s.profiles.id });
    id[k] = r.id;
  }
  const hari = (n: number) => new Date(Date.now() - n * 864e5);
  const iso = (n: number) => hari(n).toISOString().slice(0, 10);
  await db.insert(s.clients).values([{ profileId: id.p1 }, { profileId: id.p4 }]);
  await db.insert(s.matches).values([
    { aId: id.p1, bId: id.p2, jalur: "influencer", skor: 91, alasan: "Sari memilih vendor lampu untuk 6 sampai 8 proyek kafe per tahun. Pembeli idealnya sama dengan Lumina.", peluang: "Vendor lampu tetap, sekitar Rp 120jt per tahun." },
    { aId: id.p1, bId: id.p8, viaId: id.p3, jalur: "jalur_hangat", skor: 86, alasan: "Kopi Senja berencana buka 12 gerai di 2027. Budi Santoso kenal pemiliknya.", peluang: "Paket pencahayaan 12 gerai." },
    { aId: id.p4, bId: id.p3, jalur: "cocok_langsung", skor: 80, alasan: "Rasa Nusantara merekrut 200 karyawan dan payroll masih manual di 18 gerai." },
    { aId: id.p6, bId: id.p12, jalur: "mitra_searah", skor: 70, alasan: "Prima melatih tim service F&B, Gerak memegang iklan F&B.", status: "japri", disetujuiAt: hari(4) },
    { aId: id.p4, bId: id.p9, jalur: "cocok_langsung", skor: 76, alasan: "Logistik Kilat punya 300 kurir harian tanpa HRIS.", status: "bertemu", jawabA: "mau", jawabB: "mau" },
    { aId: id.p1, bId: id.p7, jalur: "mitra_searah", skor: 82, alasan: "Bangun Karya mengerjakan fit-out kafe dan butuh supplier lampu.", status: "proposal", jawabA: "mau", jawabB: "mau", nilai: 85e6 },
    { aId: id.p1, bId: id.p10, jalur: "sinyal_beli", skor: 88, alasan: "Hotel Asri renovasi lobi 2027.", status: "deal", jawabA: "mau", jawabB: "mau", nilai: 240e6, feePersen: "10", feeStatus: "belum" },
  ]);
  const ses: [number, string][] = [[23, "p1"], [30, "p4"], [32, "p12"], [38, "p2"], [47, "p6"], [53, "p11"], [60, "p3"], [60, "p5"], [66, "p9"], [19, "p10"], [150, "p11"]];
  for (let w = 1; w < 26; w++) for (let i = 0; i < (w % 5 === 0 ? 1 : 4); i++) ses.push([w * 7 + i, ["p1", "p2", "p3", "p4"][i]]);
  await db.insert(s.sessions121).values(ses.map(([d, k]) => ({ profileId: id[k], tanggal: iso(d), sumber: "impor", nextStep: k === "p2" && d === 38 ? "Kenalkan ke Lumina" : null })));
  await db.insert(s.schedules).values([
    { profileId: id.p7, mulai: new Date(Date.now() + 2 * 864e5), tempat: "Kopi Tuku Cipete", agenda: "Bahas supplier lampu" },
    { profileId: id.p3, mulai: new Date(Date.now() + 3 * 864e5), tempat: "Zoom", agenda: "Kebutuhan HRIS" },
  ]);
  await db.insert(s.referrals).values([
    { profileId: id.p6, tanggal: iso(48), arah: "masuk", deskripsi: "Dewi kenalkan ke HR grup ritel" },
    { profileId: id.p1, tanggal: iso(71), arah: "masuk", deskripsi: "Hendra kenalkan ke pemilik 3 kafe", status: "jadi", nilai: 45e6 },
  ]);
  console.log("Data contoh terisi:", Object.keys(id).length, "profil");
  await sql.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
