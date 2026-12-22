import Link from "next/link";
import { Fragment } from "react";
import { KELOMPOK, type Peristiwa } from "@/lib/riwayat-dasar";
import { ISIAN_SESI, LABEL_SESI } from "@/lib/sesi-dasar";
import { tgl } from "@/lib/format";

const urutIsi = ISIAN_SESI.map(([k]) => k as string);
const AWAL = 25;

/** Garis waktu semua kejadian dengan satu orang. Pertemuan bisa dibuka untuk membaca isinya. */
export function Riwayat({ isi, pid, pilih = "", semua }: { isi: Peristiwa[]; pid: string; pilih?: string; semua?: boolean }) {
  const cocok = isi.filter((x) => !pilih || x.jenis === pilih);
  const tampil = semua ? cocok : cocok.slice(0, AWAL);
  const url = (r: string, lagi = false) => `/network/${pid}?${new URLSearchParams({ ...(r ? { r } : {}), ...(lagi ? { semua: "1" } : {}) })}#riwayat`;
  const terbuka = tampil.find((x) => x.sesi)?.kunci;
  return (
    <>
      <div className="lab" id="riwayat" style={{ marginTop: 20 }}>Riwayat lengkap <span className="c">{isi.length}</span></div>
      <div className="row" style={{ gap: 6, marginBottom: 10 }}>
        {KELOMPOK.map(([k, l]) => <Link key={k} href={url(k)} scroll={false} className={`btn sm ${pilih === k ? "" : "line"}`} aria-current={pilih === k ? "true" : undefined}>{l}</Link>)}
      </div>
      {tampil.length === 0 && <p className="sub">Belum ada.</p>}
      <ol className="jejak">
        {tampil.map((x) => {
          const c = (x.sesi?.catatan ?? {}) as Record<string, string>;
          if (!x.sesi) return <li key={x.kunci} className={x.jenis}><b>{x.judul}</b><span className="s">{tgl(x.waktu)}</span>{x.teks && <p>{x.teks}</p>}</li>;
          const s = x.sesi;
          const ada = [
            ...Object.entries(c).sort(([a], [b]) => (urutIsi.indexOf(a) + 1 || 99) - (urutIsi.indexOf(b) + 1 || 99)).map(([k, v]) => [LABEL_SESI[k] ?? k, v]),
            ["Langkah berikutnya", s.nextStep], ["Chapter", s.chapter], ["Klasifikasi", s.klasifikasi], ["Siapa dikenal", s.siapaDikenal], ["Cocok jadi klien", s.cocokJadiKlien],
          ].filter(([, v]) => v) as [string, string][];
          const inti = c.dibahas || c.kabar || c.peluang || c.notes || c.masalah || (s.nextStep ? `Langkah berikutnya: ${s.nextStep}` : "Tidak ada catatan isi");
          return (
            <li key={x.kunci} className="temu">
              <details className="sesi" open={x.kunci === terbuka}>
                <summary><b>{x.judul}</b><span className="s">{tgl(s.tanggal)}</span><span className="potong">{inti}</span></summary>
                {ada.length ? <dl className="kv" style={{ marginTop: 8 }}>{ada.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd style={{ whiteSpace: "pre-line" }}>{v}</dd></Fragment>)}</dl> : <p>Tidak ada catatan.</p>}
                <Link className="btn sm line" style={{ marginTop: 10 }} href={`/network/${pid}/sesi?s=${s.id}`}>Ubah catatan</Link>
              </details>
            </li>
          );
        })}
      </ol>
      {tampil.length < cocok.length && <Link className="btn sm line" scroll={false} href={url(pilih, true)}>Lihat semua ({cocok.length})</Link>}
    </>
  );
}
