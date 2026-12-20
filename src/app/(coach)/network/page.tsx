import Link from "next/link";
import { cariNetwork, daftarIndustri, jumlahProfil, FILTER_NETWORK } from "@/lib/data";
import { kirimPesan } from "@/lib/chat";
import { tgl, DALAM } from "@/lib/format";

const TANYA = ["Siapa interior designer yang pegang proyek kafe?", "Siapa yang lama tidak saya sapa?", "Industri apa yang masih kosong?"];

type SP = { q?: string; f?: string; ind?: string };
const qs = (sp: SP, ubah: Partial<SP>) => {
  const v = { ...sp, ...ubah };
  const u = new URLSearchParams();
  if (v.q) u.set("q", v.q);
  if (v.f) u.set("f", v.f);
  if (v.ind) u.set("ind", v.ind);
  const t = u.toString();
  return "/network" + (t ? "?" + t : "");
};

export default async function Network({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = (sp.f ?? "").split(",").filter(Boolean);
  const ada = Boolean(sp.q || f.length || sp.ind);
  const [total, inds, hasil] = await Promise.all([jumlahProfil(), daftarIndustri(), ada ? cariNetwork({ q: sp.q, f, ind: sp.ind }) : Promise.resolve([])]);

  return (
    <>
      <h1>Network</h1>
      <p className="hint" style={{ marginTop: 8 }}>{total} profil. Yang tampil hanya sesuai filter atau pencarian.</p>
      <form className="row" style={{ margin: "8px 0" }} action="/network">
        <input type="search" name="q" defaultValue={sp.q} placeholder="Cari nama, bisnis, produk…" aria-label="Cari" style={{ flex: "1 1 240px" }} />
        <select name="ind" defaultValue={sp.ind ?? ""} aria-label="Bidang industri" style={{ flex: "1 1 160px", maxWidth: 260 }}>
          <option value="">Semua industri</option>
          {inds.map((i) => <option key={i}>{i}</option>)}
        </select>
        {sp.f && <input type="hidden" name="f" value={sp.f} />}
        <button className="btn sm">Cari</button>
      </form>
      <div className="chips">
        {FILTER_NETWORK.map(([k, l]) => {
          const on = f.includes(k);
          const baru = on ? f.filter((x) => x !== k) : [...f, k];
          return <Link key={k} scroll={false} href={qs(sp, { f: baru.join(",") })} className={on ? "on" : ""} aria-pressed={on}>{l}</Link>;
        })}
        {ada && <Link scroll={false} href="/network">Hapus filter</Link>}
      </div>

      {!ada ? (
        <div className="card empty" style={{ marginTop: 14 }}>
          <h2>Pilih filter atau cari</h2>
          <p className="muted" style={{ marginTop: 6 }}>Data tidak ditampilkan semua sebelum Coach memilih. Atau tanya asisten:</p>
          <form action={kirimPesan} className="chips" style={{ justifyContent: "center", marginTop: 12, flexWrap: "wrap", overflow: "visible" }}>
            {TANYA.map((q) => <button key={q} name="isi" value={q}>{q}</button>)}
          </form>
        </div>
      ) : (
        <>
          <p className="sub" style={{ marginTop: 12 }}>{hasil.length} dari {total} profil.</p>
          <div className="tblw">
            <table className="nt">
              <thead><tr><th>NAMA · BISNIS</th><th className="hm">BIDANG</th><th>STATUS</th><th className="hm">121 TERAKHIR</th><th className="hm">SEDANG MENCARI</th></tr></thead>
              <tbody>
                {hasil.map(({ p, last }) => (
                  <tr className="r" key={p.id}>
                    <td><Link href={`/network/${p.id}`}><b>{p.nama}</b><div className="sub">{p.bisnis}</div></Link></td>
                    <td className="hm sub">{p.subIndustri ?? p.industri ?? "-"}</td>
                    <td>{p.klien ? <span className="tag">Klien</span> : p.kenalCoach ? <><span className="dots">{[1, 2, 3].map((i) => <i key={i} className={i <= p.kedalaman ? "f" : ""} />)}</span> <span className="sub">{DALAM[p.kedalaman]}</span></> : <span className="tag y">Riset AI</span>}</td>
                    <td className="hm sub">{last ? tgl(last) : "-"}</td>
                    <td className="hm sub">{p.sedangMencari ?? "-"}</td>
                  </tr>
                ))}
                {hasil.length === 0 && <tr><td colSpan={5} className="sub">Tidak ada yang cocok.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
