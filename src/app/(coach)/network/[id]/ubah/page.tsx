import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";
import { daftarBni } from "@/lib/bni-server";
import { IsianBni } from "@/components/isian-bni";
import { gabungProfil, hapusProfil, ubahProfil } from "@/lib/profil-aksi";

const TEKS: [string, string, string][] = [
  ["bisnis", "Nama bisnis", "bisnis"], ["industri", "Industri", "industri"], ["subIndustri", "Sub industri", "subIndustri"], ["produk", "Produk", "produk"],
  ["pembeliIdeal", "Pembeli ideal", "pembeliIdeal"], ["wilayah", "Wilayah", "wilayah"], ["nilaiTransaksi", "Nilai transaksi", "nilaiTransaksi"],
  ["sedangMencari", "Sedang mencari", "sedangMencari"], ["mitraSearah", "Mitra Searah", "mitraSearah"], ["kota", "Kota", "kota"], ["wa", "WhatsApp", "wa"], ["email", "Email", "email"],
];

export default async function Ubah({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ galat?: string }> }) {
  await wajibCoach();
  const { id } = await params;
  const sp = await searchParams;
  const [[p], bni, lain] = await Promise.all([
    db.select().from(s.profiles).where(eq(s.profiles.id, id)),
    daftarBni(),
    db.select({ nama: s.profiles.nama, bisnis: s.profiles.bisnis }).from(s.profiles).where(and(isNull(s.profiles.dihapusAt), sql`${s.profiles.id} <> ${id}`)).orderBy(asc(s.profiles.nama)).limit(2000),
  ]);
  if (!p) notFound();
  const d = (p.data ?? {}) as Record<string, unknown>;
  const nilai = p as unknown as Record<string, string | null>;
  return (
    <div style={{ maxWidth: 640 }}>
      <Link prefetch={false} href={`/network/${id}`} className="small">← Detail</Link>
      <h1 style={{ marginTop: 8 }}>Ubah profil</h1>
      <form action={ubahProfil} className="card" style={{ marginTop: 12 }}>
        <input type="hidden" name="id" value={id} />
        <label className="l" htmlFor="u-nama">Nama</label>
        <input id="u-nama" name="nama" type="text" defaultValue={p.nama} required autoComplete="off" />
        {TEKS.map(([k, l, f]) => (
          <div key={k}>
            <label className="l" htmlFor={`u-${k}`}>{l}</label>
            <input id={`u-${k}`} name={k} type="text" defaultValue={nilai[f] ?? ""} autoComplete="off" />
          </div>
        ))}
        <label className="l" htmlFor="u-b2">B2B atau B2C</label>
        <select id="u-b2" name="b2" defaultValue={p.b2 ?? ""}><option value="">-</option><option>B2B</option><option>B2C</option><option>Keduanya</option></select>
        <label className="l" htmlFor="u-urg">Urgensi</label>
        <select id="u-urg" name="urgensi" defaultValue={p.urgensi ?? ""}><option value="">-</option><option>Sekarang</option><option>3 bulan lagi</option><option>Sekadar terbuka</option></select>
        <IsianBni daftar={bni} awal={{ bni: d.bni === true || Boolean(d.chapter), chapter: String(d.chapter ?? ""), region: String(d.region ?? "") }} />
        <label className="row small" style={{ marginTop: 12 }}><input type="checkbox" name="kenal" value="1" defaultChecked={p.kenalCoach} /> Kenal Coach</label>
        <label className="row small" style={{ marginTop: 6 }}><input type="checkbox" name="klien" value="1" defaultChecked={p.klien} /> Klien</label>
        <button className="btn full" style={{ marginTop: 14 }}>Simpan</button>
      </form>

      <form action={gabungProfil} className="card" style={{ marginTop: 12 }}>
        <b>Gabungkan dengan profil lain</b>
        <p className="sub" style={{ marginTop: 4 }}>Untuk duplikat. Semua 121, referral, jadwal, dan simpul pindah ke profil yang dipilih, lalu profil ini dihapus.</p>
        {sp.galat === "gabung" && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 6 }}>Profil tujuan tidak ditemukan. Pilih dari daftar yang muncul saat mengetik.</p>}
        <input type="hidden" name="id" value={id} />
        <input name="ke" type="text" list="dl-gabung" placeholder="Ketik nama profil tujuan" autoComplete="off" required style={{ marginTop: 8 }} />
        <datalist id="dl-gabung">{lain.map((x, i) => <option key={i} value={`${x.nama} · ${x.bisnis}`} />)}</datalist>
        <button className="btn sm line" style={{ marginTop: 10 }}>Gabungkan</button>
      </form>

      <form action={hapusProfil} className="card" style={{ marginTop: 12 }}>
        <b>Hapus profil</b>
        <p className="sub" style={{ marginTop: 4 }}>Profil disembunyikan dari Network. Data 121 tetap tersimpan di database.</p>
        <input type="hidden" name="id" value={id} />
        <label className="row small" style={{ marginTop: 8 }}><input type="checkbox" required /> Ya, hapus profil ini</label>
        <button className="btn sm line" style={{ marginTop: 10 }}>Hapus</button>
      </form>
    </div>
  );
}
