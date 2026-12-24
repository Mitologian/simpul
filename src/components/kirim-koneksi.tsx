import Link from "next/link";
import { gantiLinkKoneksi, siapkanKartu } from "@/lib/aksi";
import { linkKoneksi } from "@/lib/koneksi";
import { bisaJawab, drafKoneksi, sisiDi } from "@/lib/koneksi-dasar";
import { depan, waUrl } from "@/lib/format";
import type { Simpul } from "@/lib/data";
import { SalinLink } from "./salin-link";

/** Pilih beberapa simpul lalu kirim sebagai satu link kartu ke orang ini. */
export async function KirimKoneksi({ p, simpul }: { p: { id: string; nama: string; wa: string | null }; simpul: Simpul[] }) {
  const n = depan(p.nama);
  const ada = simpul.filter((r) => !r.a.dihapusAt && !r.b.dihapusAt).map((r) => ({ ...r, sisi: sisiDi(r.m, p.id)!, lain: r.m.aId === p.id ? r.b : r.a }));
  const usul = ada.filter((x) => x.m.status === "antrean" && x.sisi === "b");
  const siap = ada.filter((x) => bisaJawab(x.m, x.sisi));
  const tanya = ada.filter((x) => x.sisi === "a" && (x.m.status === "antrean" || (x.m.status === "japri" && x.m.jawabB === "belum")));
  if (!usul.length && !siap.length && !tanya.length) return null;
  const url = siap.length ? await linkKoneksi(p.id) : "";
  const pesan = siap.length ? drafKoneksi(n, siap.length, url) : "";
  return (
    <div className="card" id="koneksi" style={{ margin: "10px 0 12px" }}>
      <b>Kirim koneksi ke {n}</b>
      {usul.length > 0 && (
        <form action={siapkanKartu.bind(null, p.id)} style={{ marginTop: 8 }}>
          <p className="sub">{usul.length} simpul cocok. Centang yang mau ditunjukkan.</p>
          {usul.map((x) => (
            <label key={x.m.id} className="row pilih" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
              <input type="checkbox" name="m" value={x.m.id} defaultChecked />
              <span className="sp"><b>{x.lain.bisnis}</b> <span className="sub">skor {x.m.skor}</span><span className="sub" style={{ display: "block" }}>{x.m.alasan}</span></span>
            </label>
          ))}
          <button className="btn sm" style={{ marginTop: 10 }}>Masukkan ke halaman {n}</button>
        </form>
      )}
      {siap.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <p><span className="tag g">{siap.length} kartu siap</span> {siap.map((x) => x.lain.bisnis).join(", ")}</p>
          <SalinLink pesan={pesan} link={url} wa={p.wa ? waUrl(p.wa, pesan) : undefined} />
          {!p.wa && <p className="sub">Nomor WhatsApp {n} belum ada, jadi pilih kontaknya sendiri di WhatsApp.</p>}
          <div className="row" style={{ marginTop: 8, gap: 6 }}>
            <a className="btn sm line" href={`${url}?lihat=1`} target="_blank" rel="noopener">Lihat halamannya</a>
            <details className="lw">
              <summary className="btn sm gray">Ganti link</summary>
              <form action={gantiLinkKoneksi.bind(null, p.id)} style={{ marginTop: 8 }}>
                <p className="sub">Link lama langsung mati. Kirim link baru ke {n} sesudahnya.</p>
                <button className="btn sm" style={{ marginTop: 6 }}>Ya, ganti link</button>
              </form>
            </details>
          </div>
        </div>
      )}
      {tanya.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <p className="sub">{n} sebagai penyedia: tanya dulu pihak yang butuh. Kalau dia tertarik, kartunya masuk ke halaman {n}.</p>
          {tanya.map((x) => <div className="row" key={x.m.id} style={{ marginTop: 6 }}><span className="sp"><b>{x.lain.bisnis}</b></span><Link prefetch={false} className="btn sm line" href={`/network/${x.lain.id}#koneksi`}>{x.m.status === "japri" ? `Menunggu ${depan(x.lain.nama)}` : `Tanya ${depan(x.lain.nama)}`}</Link></div>)}
        </div>
      )}
    </div>
  );
}
