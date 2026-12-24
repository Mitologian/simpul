import Link from "next/link";
import { halamanNetwork, daftarIndustri, jumlahProfil, FILTER_NETWORK, URUTAN_NETWORK, daftarChapter } from "@/lib/data";
import { tgl, DALAM } from "@/lib/format";

type SP = { q?: string; f?: string; ind?: string; ch?: string; u?: string; h?: string };
const qs = (sp: SP, ubah: Partial<SP>) => {
  const v = { ...sp, ...ubah };
  const u = new URLSearchParams();
  if (v.q) u.set("q", v.q);
  if (v.f) u.set("f", v.f);
  if (v.ind) u.set("ind", v.ind);
  if (v.ch) u.set("ch", v.ch);
  if (v.u && v.u !== "terbaru") u.set("u", v.u);
  if (v.h && v.h !== "1") u.set("h", v.h);
  const t = u.toString();
  return "/network" + (t ? "?" + t : "");
};

export default async function Network({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = (sp.f ?? "").split(",").filter(Boolean);
  const urut = URUTAN_NETWORK.some(([k]) => k === sp.u) ? String(sp.u) : "terbaru";
  const [total, inds, chaps, { baris, total: n, halaman, maks }] = await Promise.all([jumlahProfil(), daftarIndustri(), daftarChapter(), halamanNetwork({ q: sp.q, f, ind: sp.ind, ch: sp.ch }, urut, Number(sp.h) || 1)]);
  const ada = Boolean(sp.q || f.length || sp.ind || sp.ch);
  const hal = (h: number) => qs({ ...sp, u: urut }, { h: String(h) });

  return (
    <>
      <div className="row"><h1 className="sp">Network</h1><Link prefetch={false} className="btn sm line" href="/pembeli">Pool pembeli</Link> <Link prefetch={false} className="btn sm" href="/network/baru">+ Tambah</Link></div>
      <form className="row" style={{ margin: "8px 0" }} action="/network">
        <input type="search" name="q" defaultValue={sp.q} placeholder="Cari nama, bisnis, produk…" aria-label="Cari" style={{ flex: "1 1 220px" }} />
        <select name="ch" defaultValue={sp.ch ?? ""} aria-label="Chapter" style={{ flex: "1 1 120px", maxWidth: 180 }}>
          <option value="">Chapter</option>
          {chaps.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select name="ind" defaultValue={sp.ind ?? ""} aria-label="Industri" style={{ flex: "1 1 130px", maxWidth: 200 }}>
          <option value="">Industri</option>
          {inds.map((i) => <option key={i}>{i}</option>)}
        </select>
        <select name="u" defaultValue={urut} aria-label="Urutan" style={{ flex: "1 1 110px", maxWidth: 150 }}>
          {URUTAN_NETWORK.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        {sp.f && <input type="hidden" name="f" value={sp.f} />}
        <button className="btn sm">Terapkan</button>
      </form>
      <div className="chips">
        {FILTER_NETWORK.map(([k, l]) => {
          const on = f.includes(k);
          const baru = on ? f.filter((x) => x !== k) : [...f, k];
          return <Link prefetch={false} key={k} scroll={false} href={qs({ ...sp, u: urut }, { f: baru.join(","), h: "1" })} className={on ? "on" : ""} aria-pressed={on}>{l}</Link>;
        })}
        {ada && <Link prefetch={false} scroll={false} href={qs({ u: urut }, {})}>Reset</Link>}
      </div>

      <div className="row" style={{ marginTop: 12 }}><p className="sub sp" style={{ margin: 0 }}>{ada ? `${n} dari ${total} profil` : `${total} profil`}</p><Link className="small" prefetch={false} href="/network/rapikan">Rapikan data</Link></div>
      <div className="tblw">
        <table className="nt">
          <thead><tr><th>NAMA · BISNIS</th><th className="hm">BIDANG</th><th>STATUS</th><th className="hm">KONTAK TERAKHIR</th><th className="hm">SEDANG MENCARI</th></tr></thead>
          <tbody>
            {baris.map(({ p, last }) => (
              <tr className="r" key={p.id}>
                <td><Link prefetch={false} href={`/network/${p.id}`}><b>{p.nama}</b><div className="sub">{p.bisnis}</div></Link></td>
                <td className="hm sub">{p.subIndustri ?? p.industri ?? "-"}</td>
                <td>{p.klien ? <span className="tag">Klien</span> : p.kenalCoach ? <><span className="dots">{[1, 2, 3].map((i) => <i key={i} className={i <= p.kedalaman ? "f" : ""} />)}</span> <span className="sub">{DALAM[p.kedalaman]}</span></> : <span className="tag y">Riset AI</span>}</td>
                <td className="hm sub">{last ? tgl(last) : "-"}</td>
                <td className="hm sub">{p.sedangMencari ?? "-"}</td>
              </tr>
            ))}
            {baris.length === 0 && <tr><td colSpan={5} className="sub">Tidak ada yang cocok.</td></tr>}
          </tbody>
        </table>
      </div>
      {maks > 1 && (
        <nav className="hal" aria-label="Halaman">
          {halaman > 1 ? <Link prefetch={false} scroll={false} href={hal(halaman - 1)}>‹ Sebelumnya</Link> : <span />}
          <span className="sub">Halaman {halaman} dari {maks}</span>
          {halaman < maks ? <Link prefetch={false} scroll={false} href={hal(halaman + 1)}>Berikutnya ›</Link> : <span />}
        </nav>
      )}
    </>
  );
}
