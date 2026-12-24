import Link from "next/link";
import { Fragment } from "react";
import { KELOMPOK, type Peristiwa } from "@/lib/riwayat-dasar";
import { esaiSesi, intiSesi, KUNCI_ESAI, LABEL_SESI } from "@/lib/sesi-dasar";
import { tgl } from "@/lib/format";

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
        {KELOMPOK.map(([k, l]) => <Link prefetch={false} key={k} href={url(k)} scroll={false} className={`btn sm ${pilih === k ? "" : "line"}`} aria-current={pilih === k ? "true" : undefined}>{l}</Link>)}
      </div>
      {tampil.length === 0 && <p className="sub">Belum ada.</p>}
      <ol className="jejak">
        {tampil.map((x) => {
          const c = (x.sesi?.catatan ?? {}) as Record<string, string>;
          if (!x.sesi) return <li key={x.kunci} className={x.jenis}><b>{x.judul}</b><span className="s">{tgl(x.waktu)}</span>{x.teks && <p>{x.teks}</p>}</li>;
          const s = x.sesi;
          const ada = [
            ...Object.entries(c).filter(([k]) => !(KUNCI_ESAI as readonly string[]).includes(k)).map(([k, v]) => [LABEL_SESI[k] ?? k, v]),
            ["Chapter", s.chapter], ["Klasifikasi", s.klasifikasi], ["Siapa dikenal", s.siapaDikenal], ["Cocok jadi klien", s.cocokJadiKlien],
          ].filter(([, v]) => v) as [string, string][];
          const esai = esaiSesi(c);
          const inti = intiSesi(c) || (s.nextStep ? `Langkah berikutnya: ${s.nextStep}` : "Belum ada isi pembicaraan");
          return (
            <li key={x.kunci} className="temu">
              <details className="sesi" open={x.kunci === terbuka}>
                <summary><b>{x.judul}</b><span className="s">{tgl(s.tanggal)}</span><span className="potong">{inti}</span></summary>
                {esai ? <p className="esai">{esai}</p> : <p>Isi pembicaraan belum ditulis.</p>}
                {s.nextStep && <p className="esai"><b>Langkah berikutnya:</b> {s.nextStep}</p>}
                {ada.length > 0 && <dl className="kv" style={{ marginTop: 8 }}>{ada.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd style={{ whiteSpace: "pre-line" }}>{v}</dd></Fragment>)}</dl>}
                <Link prefetch={false} className={`btn sm${esai ? " line" : ""}`} style={{ marginTop: 10 }} href={`/network/${pid}/sesi?s=${s.id}`}>{esai ? "Ubah catatan" : "Isi catatan"}</Link>
              </details>
            </li>
          );
        })}
      </ol>
      {tampil.length < cocok.length && <Link prefetch={false} className="btn sm line" scroll={false} href={url(pilih, true)}>Lihat semua ({cocok.length})</Link>}
    </>
  );
}
