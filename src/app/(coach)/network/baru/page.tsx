import Link from "next/link";
import { wajibCoach } from "@/lib/auth";
import { daftarBni } from "@/lib/bni-server";
import { IsianBni } from "@/components/isian-bni";
import { tambahOrang } from "@/lib/profil-aksi";

export default async function Baru({ searchParams }: { searchParams: Promise<{ galat?: string }> }) {
  await wajibCoach();
  const sp = await searchParams;
  const bni = await daftarBni();
  return (
    <div style={{ maxWidth: 560 }}>
      <Link href="/network" className="small">← Network</Link>
      <h1 style={{ marginTop: 8 }}>Tambah orang</h1>
      <form action={tambahOrang} className="card" style={{ marginTop: 12 }}>
        {sp.galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600 }}>Nama wajib diisi.</p>}
        <label className="l" htmlFor="n-nama">Nama</label>
        <input id="n-nama" name="nama" type="text" required autoComplete="off" />
        <label className="l" htmlFor="n-bisnis">Nama bisnis</label>
        <input id="n-bisnis" name="bisnis" type="text" autoComplete="off" />
        <IsianBni daftar={bni} />
        <button className="btn full" style={{ marginTop: 14 }}>Simpan, lalu lengkapi</button>
      </form>
    </div>
  );
}
