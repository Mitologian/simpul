import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";
import { hapusSesi, simpanSesi } from "@/lib/aksi-sesi";
import { esaiSesi, intiSesi, MAKS_ISI, SUMBER_UPDATE } from "@/lib/sesi-dasar";
import { KOLOM_INTI, kolomKosong } from "@/lib/data";
import { DALAM, depan, hariIni, tgl } from "@/lib/format";
import { ALASAN_LOSS, PELUANG_DITAWARKAN } from "@/lib/tahap-peluang";
import { geserHari } from "@/lib/rujukan";

/** Catat pertemuan: satu esai isi pembicaraan dan langkah berikutnya. Dipakai untuk semua 121, termasuk yang pertama, dan ubah catatan (?s=id). */
export default async function CatatSesi({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ s?: string; jenis?: string; galat?: string; profil?: string }> }) {
  await wajibCoach();
  const { id } = await params;
  const sp = await searchParams;
  const [[p], semua, ditawarkan] = await Promise.all([
    db.select().from(s.profiles).where(eq(s.profiles.id, id)),
    db.select().from(s.sessions121).where(and(eq(s.sessions121.profileId, id))).orderBy(desc(s.sessions121.tanggal), desc(s.sessions121.createdAt)),
    db.select().from(s.peluang).where(and(eq(s.peluang.profileId, id), inArray(s.peluang.status, PELUANG_DITAWARKAN))),
  ]);
  if (!p) notFound();
  const ubah = sp.s ? semua.find((x) => x.id === sp.s) : undefined;
  if (sp.s && !ubah) notFound();
  const ke = semua.filter((x) => x.sumber !== SUMBER_UPDATE).length + 1;
  const luar = ubah ? ubah.sumber === SUMBER_UPDATE : sp.jenis === "luar";
  const akhir = semua[0];
  const kosong = kolomKosong(p);
  const tawaran = ubah ? [] : ditawarkan;
  const c = (ubah?.catatan ?? {}) as Record<string, string>;
  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <Link prefetch={false} href={`/network/${id}`} className="small">← {p.nama}</Link>
      <h1 style={{ marginTop: 8 }}>{ubah ? "Ubah catatan" : luar ? "Catat obrolan" : `Catat 121 ke-${ke}`}</h1>
      <p className="sub">{p.nama} · {p.bisnis}</p>
      {sp.profil && <p className="hint" role="status" style={{ marginTop: 8 }}>Profil tersimpan. Sekarang isi pembicaraannya.</p>}
      {!ubah && !luar && (kosong.length > 0 ? (
        <div className="gapb">
          <b>Profil bisnis {KOLOM_INTI.length - kosong.length}/{KOLOM_INTI.length} terisi.</b> Cukup diisi sekali, boleh kapan saja.
          <div className="row" style={{ marginTop: 8, gap: 6 }}>
            <Link prefetch={false} className="btn sm line" href={`/catat?p=${id}&cara=saya&balik=1`}>Lengkapi profil</Link>
            <Link prefetch={false} className="btn sm line" href={`/catat?p=${id}&cara=dia`}>Minta {depan(p.nama)} isi</Link>
          </div>
        </div>
      ) : <p className="small" style={{ marginTop: 8 }}>Profil bisnis sudah lengkap. <Link prefetch={false} href={`/network/${id}/ubah`}>Ubah</Link></p>)}
      {!ubah && akhir && (
        <div className="card" style={{ marginTop: 12 }}>
          <b>Terakhir, {tgl(akhir.tanggal)}</b>
          <p className="sub" style={{ marginTop: 4, whiteSpace: "pre-line" }}>{intiSesi(akhir.catatan).slice(0, 400) || "Belum ada isi pembicaraan."}</p>
          {akhir.nextStep && <p style={{ marginTop: 4, fontSize: 14 }}>Langkah berikutnya waktu itu: {akhir.nextStep}</p>}
        </div>
      )}
      {sp.galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 10 }}>Isi dulu apa yang dibahas.</p>}
      <form action={simpanSesi.bind(null, id, ubah?.id ?? null)} style={{ marginTop: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10 }}>
          <div>
            <label className="l" htmlFor="s-jenis">Jenis</label>
            <select id="s-jenis" name="jenis" defaultValue={luar ? "luar" : "121"}>
              <option value="121">{ubah ? "121" : `121 (ke-${ke})`}</option>
              <option value="luar">Di luar 121</option>
            </select>
          </div>
          <div>
            <label className="l" htmlFor="s-tgl">Tanggal</label>
            <input id="s-tgl" name="tanggal" type="date" defaultValue={ubah?.tanggal ?? hariIni()} max={hariIni()} />
          </div>
        </div>
        <label className="l" htmlFor="s-dibahas">Apa yang dibahas?</label>
        <textarea id="s-dibahas" name="dibahas" rows={9} required={!ubah} defaultValue={esaiSesi(c)} maxLength={MAKS_ISI}
          placeholder="Tulis bebas: topik, kabar baru, kebutuhan, deal, orang yang bisa dikenalkan, hal penting yang perlu diingat." />
        <label className="l" htmlFor="s-next">What&apos;s next? Langkah berikutnya</label>
        <input id="s-next" name="next" type="text" defaultValue={ubah?.nextStep ?? ""} placeholder="Mis. kirim proposal minggu depan" maxLength={300} />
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
        {!ubah && (
          <details className="lw" style={{ marginTop: 16 }}>
            <summary className="btn sm gray">Tambahan (opsional)</summary>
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
          </details>
        )}
        <button className="btn full" style={{ marginTop: 18 }}>Simpan</button>
        {!ubah && <button className="btn full line" style={{ marginTop: 8 }} name="lanjut" value="jadwal">Simpan dan jadwalkan 121 berikutnya</button>}
      </form>
      {!ubah && !luar && <p className="small" style={{ marginTop: 14 }}>Punya rekaman, transkrip, atau file? <Link prefetch={false} href={`/catat?p=${id}&cara=file`}>Biar AI yang merangkum</Link></p>}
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
