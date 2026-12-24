import Link from "next/link";
import { desc, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";
import { ringkasKebutuhan } from "@/lib/pembeli-dasar";
import { tgl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PoolPembeli() {
  await wajibCoach();
  const daftar = await db.select().from(s.pembeli).where(isNull(s.pembeli.dihapusAt)).orderBy(desc(s.pembeli.createdAt)).limit(200);
  return (
    <div>
      <Link prefetch={false} href="/network" className="small">← Network</Link>
      <div className="row" style={{ marginTop: 8 }}><h1 className="sp">Pool pembeli</h1><Link prefetch={false} className="btn sm" href="/pembeli/baru">+ Tambah</Link></div>
      <p className="sub" style={{ marginTop: 6 }}>Orang korporat, procurement, HRD, dan klien Coach. Hanya sebagai pembeli, terpisah dari Network pebisnis.</p>
      <p className="sub" style={{ marginTop: 12 }}>{daftar.length} pembeli</p>
      <div className="tblw">
        <table className="nt">
          <thead><tr><th>NAMA · PERUSAHAAN</th><th className="hm">PERAN</th><th>KEBUTUHAN</th><th className="hm">MASUK</th></tr></thead>
          <tbody>
            {daftar.map((p) => (
              <tr className="r" key={p.id}>
                <td><Link prefetch={false} href={`/pembeli/${p.id}`}><b>{p.nama}</b><div className="sub">{p.perusahaan}</div></Link></td>
                <td className="hm sub">{p.jabatan ?? "-"}</td>
                <td className="sub">{ringkasKebutuhan(p.data)}</td>
                <td className="hm sub">{tgl(p.createdAt)}</td>
              </tr>
            ))}
            {daftar.length === 0 && <tr><td colSpan={4} className="sub">Belum ada pembeli. Tekan Tambah untuk membuat link atau mengisi sendiri.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
