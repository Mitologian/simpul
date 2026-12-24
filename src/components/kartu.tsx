import Link from "next/link";
import { nilaiFee } from "@/lib/catat";
import { setujuiSimpul, lewatiSimpul, feeMasuk } from "@/lib/aksi";
import { inisial, depan, rp, waUrl } from "@/lib/format";
import type { Simpul } from "@/lib/data";

export const JALUR: Record<string, string> = {
  kebutuhan: "Sedang butuh", pembuka_pintu: "Pembuka pintu", cocok_langsung: "Sesuai target", sinyal_beli: "Perlu digali", mitra_searah: "Mitra Searah", influencer: "Influencer", jalur_hangat: "Jalur hangat",
};
export const LABEL_STATUS: Record<string, string> = {
  antrean: "usulan", japri: "menunggu jawaban", grup: "siap dibuat grup", bertemu: "sudah dikenalkan", proposal: "tahap proposal", deal: "jadi deal", gagal: "tidak jadi", dilewati: "tidak cocok",
};
export const ALASAN_LEWATI = ["Sudah saling kenal", "Waktunya belum tepat", "Skala tidak cocok", "Ada konflik kepentingan", "Lainnya"];

export function Pasangan({ a, b }: { a: string; b: string }) {
  return <div className="pair"><div className="av">{inisial(a)}</div><div className="av">{inisial(b)}</div></div>;
}

export function TombolLewati({ id }: { id: string }) {
  return (
    <details className="lw">
      <summary className="btn sm gray">Tidak cocok</summary>
      <form action={lewatiSimpul} className="lwf">
        <input type="hidden" name="id" value={id} />
        <span className="sub" style={{ flexBasis: "100%" }}>Kenapa? Pilih satu, kartu ini langsung ditutup dan AI belajar dari alasannya.</span>
        {ALASAN_LEWATI.map((a) => <button key={a} name="alasan" value={a}>{a}</button>)}
      </form>
    </details>
  );
}

/** Kartu simpul baru di laporan asisten. */
export function KartuSimpulBaru({ r }: { r: Simpul }) {
  const { m, a, b, via } = r;
  return (
    <div className="acard">
      <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
        <Pasangan a={a.nama} b={b.nama} />
        <div className="sp">
          <div className="ty2">Simpul baru · skor {m.skor} · {JALUR[m.jalur] ?? m.jalur}</div>
          <b>{a.bisnis} × {b.bisnis}</b>
          <p className="sub" style={{ marginTop: 2 }}>{m.alasan}{via ? ` Lewat ${depan(via.nama)}.` : ""}</p>
        </div>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <form action={setujuiSimpul.bind(null, m.id)}><button className="btn sm">{via ? `Setuju, minta ${depan(via.nama)}` : "Setuju, siapkan pesan"}</button></form>
        <TombolLewati id={m.id} />
        <Link prefetch={false} className="btn sm line" href={`/simpul/${m.id}`}>Detail</Link>
      </div>
    </div>
  );
}

export function KartuMenunggu({ r }: { r: Simpul }) {
  const { m, a, b } = r;
  const siapa = m.jawabB === "belum" ? b : a;
  return (
    <div className="acard">
      <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
        <div className="av y">{inisial(siapa.nama)}</div>
        <div className="sp">
          <div className="ty2 y">Menunggu jawaban</div>
          <b>{depan(siapa.nama)} belum jawab</b>
          <p className="sub" style={{ marginTop: 2 }}>Intro {a.bisnis} × {b.bisnis}.</p>
        </div>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        {siapa.wa && <a className="btn sm wa" target="_blank" rel="noopener" href={waUrl(siapa.wa, `Halo ${depan(siapa.nama)}, mengingatkan soal perkenalan yang saya kirim kemarin. Link-nya masih bisa dibuka.`)}>Ingatkan via WA</a>}
        <Link prefetch={false} className="btn sm line" href={`/simpul/${m.id}`}>Detail</Link>
      </div>
    </div>
  );
}

export function KartuFee({ r }: { r: Simpul }) {
  const { m, a, b } = r;
  const fee = nilaiFee(m);
  return (
    <div className="acard">
      <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
        <div className="av gr">Rp</div>
        <div className="sp">
          <div className="ty2 g">Fee belum masuk</div>
          <b>Fee {b.bisnis} {rp(fee)}</b>
          <p className="sub" style={{ marginTop: 2 }}>Deal {a.bisnis} × {b.bisnis} senilai {rp(m.nilai ?? 0)}.</p>
        </div>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <form action={feeMasuk.bind(null, m.id)}><button className="btn sm">Tandai sudah masuk</button></form>
      </div>
    </div>
  );
}
