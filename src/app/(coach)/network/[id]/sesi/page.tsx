import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";
import { hapusSesi, simpanSesi } from "@/lib/aksi-sesi";
import { ISIAN_SESI, SUMBER_UPDATE } from "@/lib/sesi-dasar";
import { DALAM, depan, hariIni, tgl } from "@/lib/format";
import { ALASAN_LOSS, PELUANG_DITAWARKAN } from "@/lib/tahap-peluang";
import { geserHari } from "@/lib/rujukan";

/** Catat pertemuan lanjutan tanpa form profil, atau ubah catatan lama (?s=id). */
export default async function CatatSesi({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ s?: string; jenis?: string; galat?: string }> }) {
  await wajibCoach();
  const { id } = await params;
  const sp = await searchParams;
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, id));
  if (!p) notFound();
  const semua = await db.select().from(s.sessions121).where(and(eq(s.sessions121.profileId, id))).orderBy(desc(s.sessions121.tanggal), desc(s.sessions121.createdAt));
  const ubah = sp.s ? semua.find((x) => x.id === sp.s) : undefined;
  if (sp.s && !ubah) notFound();
  const ke = semua.filter((x) => x.sumber !== SUMBER_UPDATE).length + 1;
  const luar = ubah ? ubah.sumber === SUMBER_UPDATE : sp.jenis === "luar";
  const akhir = semua[0];
  const tawaran = ubah ? [] : await db.select().from(s.peluang).where(and(eq(s.peluang.profileId, id), inArray(s.peluang.status, PELUANG_DITAWARKAN)));
  const c = (ubah?.catatan ?? {}) as Record<string, string>;
  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <Link href={`/network/${id}`} className="small">← {p.nama}</Link>
      <h1 style={{ marginTop: 8 }}>{ubah ? "Ubah catatan" : "Catat pertemuan"}</h1>
      <p className="sub">{p.nama} · {p.bisnis}</p>
      {!ubah && akhir && (
        <div className="card" style={{ marginTop: 12 }}>
          <b>Terakhir, {tgl(akhir.tanggal)}</b>
          <p className="sub" style={{ marginTop: 4 }}>{akhir.catatan?.dibahas || akhir.catatan?.notes || akhir.catatan?.masalah || "Tidak ada catatan isi."}</p>
          {akhir.nextStep && <p style={{ marginTop: 4, fontSize: 14 }}>Langkah berikutnya waktu itu: {akhir.nextStep}</p>}
        </div>
      )}
      {sp.galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 10 }}>Isi minimal satu bagian dulu.</p>}
      <form action={simpanSesi.bind(null, id, ubah?.id ?? null)} style={{ marginTop: 12 }}>
        <label className="l" htmlFor="s-jenis">Jenis</label>
        <select id="s-jenis" name="jenis" defaultValue={luar ? "luar" : "121"}>
          <option value="121">{ubah ? "121" : `121 (ke-${ke})`}</option>
          <option value="luar">Di luar 121: WhatsApp, telepon, acara</option>
        </select>
        <label className="l" htmlFor="s-tgl">Tanggal</label>
        <input id="s-tgl" name="tanggal" type="date" defaultValue={ubah?.tanggal ?? hariIni()} max={hariIni()} />
        {ISIAN_SESI.map(([k, label, contoh]) => (
          <div key={k}>
            <label className="l" htmlFor={`s-${k}`}>{label}</label>
            <textarea id={`s-${k}`} name={k} rows={3} defaultValue={c[k] ?? ""} placeholder={contoh} maxLength={4000} />
          </div>
        ))}
        {tawaran.map((x) => (
          <div key={x.id}>
            <label className="l" htmlFor={`s-p-${x.id}`}>Tawaran Coach: {x.produk}</label>
            <select id={`s-p-${x.id}`} name={`peluang_${x.id}`} defaultValue="">
              <option value="">Masih jalan</option>
              <option value="berhasil">Deal</option>
              {ALASAN_LOSS.map((a) => <option key={a} value={`gagal:${a}`}>Loss: {a}</option>)}
            </select>
          </div>
        ))}
        <label className="l" htmlFor="s-next">Langkah berikutnya?</label>
        <input id="s-next" name="next" type="text" defaultValue={ubah?.nextStep ?? ""} placeholder="Mis. ketemu lagi setelah raker Januari" maxLength={300} />
        {!ubah && (
          <>
            <label className="l" htmlFor="s-janji">Janji Coach ke {depan(p.nama)}</label>
            <textarea id="s-janji" name="janji" rows={2} placeholder="Satu janji per baris. Diingatkan di laporan pagi." maxLength={2000} />
            <label className="l" htmlFor="s-batas">Janji ditepati paling lambat</label>
            <input id="s-batas" name="batas" type="date" defaultValue={geserHari(hariIni(), 3)} />
            <label className="l" htmlFor="s-dalam">Hubungan sekarang</label>
            <select id="s-dalam" name="kedalaman" defaultValue={String(Math.max(1, p.kedalaman))}>
              {[1, 2, 3].map((n) => <option key={n} value={n}>{DALAM[n]}</option>)}
            </select>
            <label className="row small" style={{ marginTop: 14 }}><input type="checkbox" name="refMasuk" value="1" /> Dia memberi saya referral</label>
            <label className="row small" style={{ marginTop: 10 }}><input type="checkbox" name="refKeluar" value="1" /> Saya memberi dia referral</label>
          </>
        )}
        <button className="btn full" style={{ marginTop: 18 }}>Simpan</button>
      </form>
      {ubah && (
        <details className="lw" style={{ marginTop: 16 }}>
          <summary className="btn sm gray">Hapus catatan ini</summary>
          <form action={hapusSesi.bind(null, id, ubah.id)} style={{ marginTop: 8 }}>
            <p className="sub">Catatan {tgl(ubah.tanggal)} dihapus permanen. Janji yang dibuat dari sini tetap ada.</p>
            <button className="btn sm" style={{ marginTop: 8 }}>Ya, hapus</button>
          </form>
        </details>
      )}
    </div>
  );
}
