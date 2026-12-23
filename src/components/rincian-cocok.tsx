import Link from "next/link";
import type { Simpul } from "@/lib/data";
import { MIN_SKOR, type Bobot } from "@/lib/cocok";
import { depan } from "@/lib/format";
import { buktiCocok, caraMulai, isianKosong, rincianSkor, type PihakCocok } from "@/lib/rincian-cocok";

function Pihak({ p }: { p: PihakCocok }) {
  const baris: [string, string | null][] = [["Bidang", [...new Set([p.industri, p.subIndustri].filter(Boolean))].join(" / ")], ["Menjual", p.produk], ["Target", p.pembeliIdeal], ["Wilayah", p.wilayah]];
  return (
    <div className="card">
      <Link href={`/network/${p.id}`} prefetch={false} style={{ color: "inherit" }}><b>{p.nama}</b></Link>
      <div className="sub">{p.bisnis}</div>
      <dl className="kv rc">{baris.map(([l, v]) => <div key={l} style={{ display: "contents" }}><dt>{l}</dt><dd>{v || <span className="sub">belum diisi</span>}</dd></div>)}</dl>
    </div>
  );
}

/** Siapa, apa yang cocok, dan bagaimana memulainya. */
export function KenapaCocok({ r }: { r: Simpul }) {
  const { m, a, b, via } = r;
  const bukti = buktiCocok(m, a, b, via), mulai = caraMulai(m, a, b);
  return (
    <>
      <div className="lab">Siapa mereka</div>
      <div className="pgrid"><Pihak p={a} /><Pihak p={b} /></div>
      <div className="lab" style={{ marginTop: 18 }}>Apa yang cocok</div>
      {bukti.length === 0 && <p className="sub">{m.alasan} Bukti rincinya tidak ditemukan di isian profil mereka sekarang.</p>}
      <ul className="bukti">{bukti.map((x) => <li key={x.judul} className={x.lemah ? "lemah" : ""}><b>{x.judul}</b><span>{x.isi}</span></li>)}</ul>
      <div className="lab" style={{ marginTop: 18 }}>Bagaimana mulainya</div>
      <p style={{ fontSize: 14.5 }}>{mulai.langkah}</p>
      <p className="sub" style={{ marginTop: 6 }}>{mulai.tanya}</p>
    </>
  );
}

export function RincianSkor({ r, bobot }: { r: Simpul; bobot: Bobot }) {
  const { m, a, b, via } = r;
  const s = rincianSkor(m, bobot, a, b, via);
  const kosong = [a, b].map((p) => [depan(p.nama), isianKosong(p)] as const).filter(([, x]) => x.length);
  return (
    <>
      <div className="lab" style={{ marginTop: 20 }}>Kenapa skornya {m.skor}</div>
      {!s ? <p className="sub">Rincian skor tidak tersimpan untuk simpul ini.</p> : <>
        <ul className="skor">{s.baris.map((x) => (
          <li key={x.faktor}>
            <div className="row" style={{ flexWrap: "nowrap" }}><b className="sp">{x.label}</b><span>{x.poin} <span className="sub">dari {x.maks}</span></span></div>
            <i aria-hidden><i style={{ width: `${x.maks ? Math.min(100, (100 * x.poin) / x.maks) : 0}%` }} /></i>
            <span className="sub">{x.kenapa}</span>
          </li>
        ))}</ul>
        <p className="sub" style={{ marginTop: 8 }}>Total {s.total} dari 100. {s.total !== m.skor && `Saat usulan dibuat skornya ${m.skor}, bobotnya sudah disesuaikan dari hasil perkenalan. `}Usulan baru muncul kalau skornya minimal {MIN_SKOR} dan ada bukti bisnisnya.</p>
      </>}
      {kosong.length > 0 && <p className="hint" style={{ marginTop: 10 }}>Supaya penilaiannya lebih pasti, lengkapi {kosong.map(([n, x]) => `profil ${n} (${x.join(", ")})`).join(" dan ")}.</p>}
    </>
  );
}
