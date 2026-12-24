import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bacaBekal, janjiTerbuka } from "@/lib/bekal";
import { tahapVCP } from "@/lib/bekal-dasar";
import { selesaiJanji, susunBekal } from "@/lib/aksi-janji";
import { tgl } from "@/lib/format";
import { Kirim } from "@/components/kirim";

export default async function HalamanBekal({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ galat?: string }> }) {
  const { id } = await params;
  const { galat } = await searchParams;
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, id));
  if (!p) notFound();
  const [b, janji, [sesi], peluang] = await Promise.all([
    bacaBekal(id), janjiTerbuka(id),
    db.select().from(s.sessions121).where(eq(s.sessions121.profileId, id)).orderBy(desc(s.sessions121.tanggal)).limit(1),
    db.select().from(s.peluang).where(and(eq(s.peluang.profileId, id), sql`${s.peluang.status} in ('baru', 'dikejar', 'ditawarkan')`)).limit(3),
  ]);
  const tahap = tahapVCP(p.kedalaman, p.kenalCoach);
  const d = (p.data ?? {}) as Record<string, unknown>;
  return (
    <div style={{ maxWidth: 760 }}>
      <Link prefetch={false} href={`/network/${id}`} className="small">← {p.nama}</Link>
      <h1 style={{ marginTop: 8 }}>Bekal 121: {p.nama}</h1>
      <p className="sub">{p.bisnis}{sesi ? ` · 121 terakhir ${tgl(sesi.tanggal)}` : " · belum pernah 121"}</p>
      {galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 8 }}>{galat}</p>}

      <div className="card" style={{ marginTop: 12 }}>
        <b>Tahap hubungan</b>
        <p style={{ marginTop: 4 }}>{tahap.label}</p>
        <p className="sub" style={{ marginTop: 2 }}>{tahap.saran}</p>
        {(d.masalah || d.minat) ? <p className="sub" style={{ marginTop: 6 }}>{d.masalah ? `Masalah yang dia sebut: ${String(d.masalah)}. ` : ""}{d.minat ? `Minat: ${String(d.minat)}.` : ""}</p> : null}
      </div>

      {janji.length > 0 && (
        <div className="card" style={{ marginTop: 12 }}>
          <b>Janji Coach yang belum ditepati</b>
          {janji.map(({ x }) => (
            <form key={x.id} action={selesaiJanji.bind(null, x.id)} className="row" style={{ marginTop: 8 }}>
              <span className="sp">{x.teks} <span className="sub">· sejak {tgl(x.createdAt.toISOString().slice(0, 10))}</span></span>
              <button className="btn sm line">Selesai</button>
            </form>
          ))}
        </div>
      )}

      {peluang.length > 0 && (
        <div className="card" style={{ marginTop: 12 }}>
          <b>Peluang yang terbuka</b>
          {peluang.map((x) => <p key={x.id} style={{ marginTop: 6 }}><b>{x.produk}</b> <span className="sub">{x.alasan}</span></p>)}
        </div>
      )}

      <div className="card" style={{ marginTop: 12 }}>
        <b>Saran AI</b>
        {b ? (
          <>
            {b.isi.belumTahu.length > 0 && <><div className="lab" style={{ marginTop: 10 }}>Yang belum Coach ketahui</div><ul>{b.isi.belumTahu.map((x) => <li key={x}>{x}</li>)}</ul></>}
            {b.isi.pertanyaan.length > 0 && <><div className="lab" style={{ marginTop: 10 }}>Pertanyaan</div><ol>{b.isi.pertanyaan.map((x) => <li key={x}>{x}</li>)}</ol></>}
            {b.isi.insight && <><div className="lab" style={{ marginTop: 10 }}>Satu insight</div><p>{b.isi.insight}</p></>}
            {b.isi.bantu && <><div className="lab" style={{ marginTop: 10 }}>Bantu lebih dulu</div><p>{b.isi.bantu}</p></>}
            {b.isi.tujuan && <><div className="lab" style={{ marginTop: 10 }}>Target di akhir pertemuan</div><p>{b.isi.tujuan}</p></>}
            <p className="sub" style={{ marginTop: 10 }}>Disusun {b.dibuat.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" })}{b.basi ? ". Data sudah berubah sejak itu." : "."}</p>
          </>
        ) : <p className="sub" style={{ marginTop: 4 }}>Belum ada. Tekan tombol di bawah, sekitar 15 detik.</p>}
        <form action={susunBekal.bind(null, id)} style={{ marginTop: 10 }}>
          <Kirim className="btn sm" label={b ? "Susun ulang" : "Susun bekal"} sibuk="Menyusun…" />
        </form>
      </div>
    </div>
  );
}
