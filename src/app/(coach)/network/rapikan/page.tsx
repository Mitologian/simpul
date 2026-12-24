import Link from "next/link";
import { wajibCoach } from "@/lib/auth";
import { SegarkanAI } from "@/components/segarkan-ai";
import { aiAktif } from "@/lib/ai";
import { sisaBelumDinilai } from "@/lib/peluang";
import { bacaRapikan } from "@/lib/rapikan";
import { bukanGanda, gabungGanda, simpanButuh } from "@/lib/aksi-rapikan";
import { depan, jadwal, waUrl } from "@/lib/format";
import type { ButuhRagu, Ganda } from "@/lib/rapikan-dasar";

type P = Awaited<ReturnType<typeof bacaRapikan>>["lain"][number];

export default async function Rapikan({ searchParams }: { searchParams: Promise<{ galat?: string; buka?: string }> }) {
  const [{ ganda, ragu, lain }, sp, sisa] = await Promise.all([bacaRapikan(), searchParams, sisaBelumDinilai(), wajibCoach()]);
  return (
    <div style={{ maxWidth: 680 }}>
      <Link prefetch={false} href="/network" className="small">← Network</Link>
      <h1 style={{ marginTop: 8 }}>Rapikan data</h1>
      {sp.galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600 }}>Profil tidak bisa digabung. Muat ulang halaman, mungkin sudah digabung sebelumnya.</p>}

      <h2 style={{ marginTop: 20 }}>Kemungkinan profil ganda ({ganda.length})</h2>
      {ganda.length === 0 && <p className="sub">Tidak ada.</p>}
      {ganda.map((g) => <KartuGanda key={g.a.id + g.b.id} g={g} />)}

      <h2 style={{ marginTop: 28 }}>Sering dibeli, atau maksudnya mitra? ({ragu.length} orang)</h2>
      <p className="sub">Beli: dia menjadi pelanggan. Mitra: saling merujuk klien, tidak membeli. Yang belum yakin biarkan kosong.</p>
      {ragu.length === 0 && <p className="sub">Semua sudah jelas.</p>}
      {ragu.map((x) => <KartuButuh key={x.p.id} {...x} />)}

      {lain.length > 0 && (
        <details className="card" style={{ marginTop: 12 }} open={Boolean(sp.buka)}>
          <summary><b>Tidak ada tanda salah paham ({lain.length})</b></summary>
          <p className="sub">Ketuk namanya kalau ternyata ada yang maksudnya mitra.</p>
          {lain.map((p) => (
            <div key={p.id} className="lainbutuh" id={`o-${p.id}`}>
              <Link prefetch={false} href={`/network/rapikan?buka=${p.id}#o-${p.id}`} scroll={false}><b>{p.nama}</b> <span className="sub">{(p.data.butuh as string[]).join(", ")}</span></Link>
              {sp.buka === p.id && <KartuButuh p={p} ragu={(p.data.butuh as string[]).map((item) => ({ item, sebab: "" }))} />}
            </div>
          ))}
        </details>
      )}

      <h2 style={{ marginTop: 28 }}>Sudah selesai merapikan?</h2>
      <p className="sub">Hitung ulang usulan antar network dan peluang untuk Coach dengan data terbaru. Yang sudah Coach putuskan tidak berubah.</p>
      <SegarkanAI aktif={aiAktif()} sisa={sisa} />
    </div>
  );
}

const KOLOM: [string, (p: P) => unknown][] = [
  ["Nama", (p) => p.nama], ["Bisnis", (p) => p.bisnis], ["Bidang", (p) => [p.industri, p.subIndustri].filter(Boolean).join(" · ")], ["WhatsApp", (p) => p.wa], ["Email", (p) => p.email],
  ["Chapter", (p) => p.data.chapter], ["Produk", (p) => p.produk], ["Pembeli ideal", (p) => p.pembeliIdeal], ["Wilayah", (p) => p.wilayah], ["Sedang mencari", (p) => p.sedangMencari], ["Yang dicari", (p) => p.data.dicari],
  ["Sering dibeli", (p) => p.data.butuh], ["Mitra Searah", (p) => p.mitraSearah],
];
const isi = (v: unknown) => (Array.isArray(v) ? v.join(", ") : v ? String(v) : "-");

function KartuGanda({ g: { a, b, sebab } }: { g: Ganda<P> }) {
  // Yang lebih dulu masuk selalu di kiri.
  const [x, y] = a.createdAt <= b.createdAt ? [a, b] : [b, a];
  const beda = KOLOM.map(([l, f]) => [l, isi(f(x)), isi(f(y))]).filter(([, p, q]) => p.toLowerCase() !== q.toLowerCase());
  return (
    <div className="card" style={{ marginTop: 12 }}>
      <b><Link prefetch={false} href={`/network/${x.id}`} style={{ color: "inherit" }}>{x.nama}</Link></b> dan <b><Link prefetch={false} href={`/network/${y.id}`} style={{ color: "inherit" }}>{y.nama}</Link></b>
      <div className="sub">{sebab}</div>
      <table className="beda">
        <thead><tr><th>{beda.length ? "Yang berbeda" : "Isinya sama"}</th><th>Pertama, {jadwal(x.createdAt)}</th><th>Kedua, {jadwal(y.createdAt)}</th></tr></thead>
        <tbody>{beda.map(([l, p, q]) => <tr key={l}><th scope="row">{l}</th><td>{p}</td><td>{q}</td></tr>)}</tbody>
      </table>
      <p className="sub">Semua 121, simpul, dan riwayat disatukan. Bagian yang kosong diisi dari profil satunya.</p>
      <div className="row" style={{ marginTop: 10 }}>
        <form action={gabungGanda}><input type="hidden" name="asal" value={x.id} /><input type="hidden" name="ke" value={y.id} /><button className={`btn sm ${sebab.startsWith("Nama") ? "" : "line"}`}>Gabungkan, utamakan yang kedua</button></form>
        <form action={gabungGanda}><input type="hidden" name="asal" value={y.id} /><input type="hidden" name="ke" value={x.id} /><button className="btn sm line">Gabungkan, utamakan yang pertama</button></form>
        <form action={bukanGanda}><input type="hidden" name="a" value={x.id} /><input type="hidden" name="b" value={y.id} /><button className="btn sm gray" data-kabar="Ditandai orang berbeda">Bukan orang yang sama</button></form>
      </div>
    </div>
  );
}

const PILIHAN = [["mitra", "Mitra"], ["beli", "Beli"], ["keduanya", "Keduanya"], ["hapus", "Hapus"]] as const;

function KartuButuh({ p, ragu }: { p: P; ragu: ButuhRagu[] }) {
  const tanya = `Halo ${depan(p.nama)}, di form Simpul Anda memilih ${ragu.map((r) => r.item).join(", ")}. Maksudnya itu yang sering Anda beli sebagai pelanggan, atau mitra yang bisa saling merujuk klien dengan Anda?`;
  return (
    <form action={simpanButuh} className="card" style={{ marginTop: 12 }}>
      <input type="hidden" name="id" value={p.id} />
      <Link prefetch={false} href={`/network/${p.id}`} style={{ color: "inherit" }}><b>{p.nama}</b></Link>
      <div className="sub">{[p.bisnis, p.subIndustri ?? p.industri].filter(Boolean).join(" · ")}</div>
      {ragu.map((r) => (
        <fieldset key={r.item} className="pilbutuh">
          <legend><b>{r.item}</b> <span className="sub">{r.sebab}</span></legend>
          <div className="opsi">
            {PILIHAN.map(([v, l]) => <label key={l}><input type="radio" name={`x:${r.item}`} value={v} defaultChecked={v === r.saran} />{l}</label>)}
          </div>
        </fieldset>
      ))}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn sm">Simpan</button>
        {p.wa && <a className="btn sm wa" target="_blank" rel="noopener" href={waUrl(p.wa, tanya)}>Tanya lewat WhatsApp</a>}
      </div>
    </form>
  );
}
