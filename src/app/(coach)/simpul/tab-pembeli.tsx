import Link from "next/link";
import { daftarSimpulPembeli } from "@/lib/simpul-pembeli";
import { ubahStatusSimpulPembeli, cariSimpulPembeli } from "@/lib/aksi-pembeli";
import { pesanKenalkan } from "@/lib/pembeli-dasar";
import { waUrl } from "@/lib/format";

const LABEL: Record<string, string> = { antrean: "Baru", dikejar: "Dikejar", dikenalkan: "Sudah dikenalkan", deal: "Deal", gagal: "Gagal", dilewati: "Dilewati" };

export async function TabPembeli() {
  const [antrean, jalan, selesai] = await Promise.all([
    daftarSimpulPembeli(["antrean"]),
    daftarSimpulPembeli(["dikejar", "dikenalkan"]),
    daftarSimpulPembeli(["deal", "gagal", "dilewati"]),
  ]);
  const kartu = (x: Awaited<ReturnType<typeof daftarSimpulPembeli>>[number], aksi: boolean) => {
    const { m, pembeli: b, penyedia: p } = x;
    const pesan = pesanKenalkan(b, p, m.kebutuhan);
    return (
      <div className="card" key={m.id}>
        <b style={{ fontSize: 15 }}>{b.perusahaan} × {p.bisnis}</b>
        <p className="sub" style={{ marginTop: 3 }}>{m.alasan}</p>
        <div className="row" style={{ marginTop: 7, gap: 5 }}>
          <span className="tag">{b.nama}</span>
          <span className="tag n">{p.nama}</span>
          <span className="tag n">{LABEL[m.status]}</span>
        </div>
        <div className="row" style={{ marginTop: 10, gap: 6 }}>
          <Link className="btn sm line" href={`/pembeli/${b.id}`}>Pembeli</Link>
          <Link className="btn sm line" href={`/network/${p.id}`}>Penyedia</Link>
          {aksi && b.wa && <a className="btn sm wa" href={waUrl(b.wa, pesan)} target="_blank" rel="noreferrer">WhatsApp pembeli</a>}
        </div>
        {aksi && (
          <div className="row" style={{ marginTop: 8, gap: 6 }}>
            {m.status === "antrean" && <form action={ubahStatusSimpulPembeli.bind(null, m.id, "dikejar")}><button className="btn sm">Kejar</button></form>}
            {m.status !== "dikenalkan" && <form action={ubahStatusSimpulPembeli.bind(null, m.id, "dikenalkan")}><button className="btn sm line">Sudah dikenalkan</button></form>}
            {m.status === "dikenalkan" && <form action={ubahStatusSimpulPembeli.bind(null, m.id, "deal")}><button className="btn sm">Deal</button></form>}
            {m.status === "dikenalkan" && <form action={ubahStatusSimpulPembeli.bind(null, m.id, "gagal")}><button className="btn sm gray">Gagal</button></form>}
            <form action={ubahStatusSimpulPembeli.bind(null, m.id, "dilewati")} className="row" style={{ gap: 6 }}>
              <input name="alasan" type="text" placeholder="Alasan lewati (boleh kosong)" aria-label="Alasan lewati" maxLength={200} style={{ maxWidth: 200 }} />
              <button className="btn sm gray">Lewati</button>
            </form>
          </div>
        )}
        {m.alasanLewati && <p className="sub" style={{ marginTop: 6 }}>Alasan: {m.alasanLewati}</p>}
      </div>
    );
  };
  return (
    <>
      <p className="hint" style={{ marginTop: 8, maxWidth: 720 }}>Pembeli dari pool dipasangkan ke penyedia di Network sesuai kebutuhannya. Hubungi pembeli dulu, kenalkan ke penyedia setelah dia mau.</p>
      <form action={cariSimpulPembeli} style={{ marginTop: 8 }}><button className="btn sm line">Cari usulan baru</button></form>
      <div className="sec">Usulan baru<span className="c">{antrean.length}</span></div>
      {antrean.length === 0 && <p className="empty-note">Belum ada usulan. Tambah pembeli di <Link href="/pembeli">Pool pembeli</Link> atau tekan Cari usulan baru.</p>}
      <div className="pgrid">{antrean.map((x) => kartu(x, true))}</div>
      {jalan.length > 0 && <><div className="sec">Berjalan<span className="c">{jalan.length}</span></div><div className="pgrid">{jalan.map((x) => kartu(x, true))}</div></>}
      {selesai.length > 0 && <><div className="sec">Selesai<span className="c">{selesai.length}</span></div><div className="pgrid">{selesai.map((x) => kartu(x, false))}</div></>}
    </>
  );
}
