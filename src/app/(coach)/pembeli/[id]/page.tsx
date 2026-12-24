import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";
import { FORM_PEMBELI, penyediaCocok } from "@/lib/pembeli-dasar";
import { hapusPembeli, simpanCatatanPembeli } from "@/lib/aksi-pembeli";
import { tgl, waUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

const teks = (v: unknown) => (Array.isArray(v) ? v.join(", ") : v == null || v === "" ? null : String(v));

export default async function Pembeli({ params }: { params: Promise<{ id: string }> }) {
  await wajibCoach();
  const { id } = await params;
  const [[b], network, jejak] = await Promise.all([
    db.select().from(s.pembeli).where(and(eq(s.pembeli.id, id), isNull(s.pembeli.dihapusAt))),
    db.select({ id: s.profiles.id, nama: s.profiles.nama, bisnis: s.profiles.bisnis, industri: s.profiles.industri, subIndustri: s.profiles.subIndustri })
    .from(s.profiles).where(isNull(s.profiles.dihapusAt)),
    db.select().from(s.jejak).where(eq(s.jejak.pembeliId, id)).orderBy(desc(s.jejak.createdAt)),
  ]);
  if (!b) notFound();
  const cocok = penyediaCocok(b.data, network);
  const baris: [string, string | null][] = [
    ["Perusahaan", b.perusahaan],
    ["Peran", b.jabatan],
    ["Bidang", b.industri],
    ...FORM_PEMBELI.filter((q) => !["kontak", "izin", "jabatan", "industri"].includes(q.kunci)).map((q): [string, string | null] => [q.teks, teks(b.data[q.kunci])]),
    ["Izin", b.izinBagikan.join("; ") || null],
    ["Sumber", b.sumber === "isi_sendiri" ? "Diisi sendiri lewat link" : "Diisi Coach"],
  ];
  return (
    <div style={{ maxWidth: 640 }}>
      <Link prefetch={false} href="/pembeli" className="small">← Pool pembeli</Link>
      <div className="row" style={{ marginTop: 8 }}>
        <h1 className="sp">{b.nama}</h1>
        {b.wa && <a className="btn sm wa" href={waUrl(b.wa, "")} target="_blank" rel="noreferrer">WhatsApp</a>}
      </div>
      <dl className="kv" style={{ marginTop: 12 }}>{baris.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v ?? <span className="sub">-</span>}</dd></Fragment>)}</dl>

      <div className="sec">Penyedia di Network yang cocok</div>
      {cocok.length === 0 && <p className="sub">Belum ada yang cocok dengan kebutuhannya.</p>}
      {cocok.map(({ p, alasan }) => (
        <Link prefetch={false} key={p.id} href={`/network/${p.id}`} className="li" style={{ display: "block", marginTop: 8 }}>
          <b>{p.nama}</b> <span className="sub">{p.bisnis}</span>
          <div className="s">{alasan}</div>
        </Link>
      ))}

      {jejak.length > 0 && <>
        <div className="sec">Riwayat<span className="c">{jejak.length}</span></div>
        <ol className="jejak">{jejak.map((x) => <li key={x.id} className="simpul"><b>{x.judul}</b><span className="s">{tgl(x.createdAt)}</span>{x.teks && <p>{x.teks}</p>}</li>)}</ol>
      </>}

      <div className="sec">Catatan Coach</div>
      <form action={simpanCatatanPembeli.bind(null, b.id)} className="card">
        <textarea name="catatan" rows={3} defaultValue={b.catatan ?? ""} maxLength={2000} aria-label="Catatan Coach" />
        <button className="btn sm" style={{ marginTop: 8 }}>Simpan catatan</button>
      </form>
      <form action={hapusPembeli.bind(null, b.id)} style={{ marginTop: 16 }}><button className="btn sm gray">Hapus dari pool</button></form>
    </div>
  );
}
