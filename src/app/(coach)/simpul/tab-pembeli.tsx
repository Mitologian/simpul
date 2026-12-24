import { FormHasil } from "@/components/form-hasil";
import Link from "next/link";
import { daftarSimpulPembeli } from "@/lib/simpul-pembeli";
import { ubahStatusSimpulPembeli, cariSimpulPembeli } from "@/lib/aksi-pembeli";
import { pesanKenalkan } from "@/lib/pembeli-dasar";
import { waUrl } from "@/lib/format";

const LABEL: Record<string, string> = { antrean: "Usulan", dikejar: "Menunggu jawaban pembeli", dikenalkan: "Sudah dikenalkan", deal: "Jadi deal", gagal: "Tidak jadi", dilewati: "Tidak cocok" };
const TIDAK_COCOK = ["Kebutuhan tidak pas", "Penyedia belum teruji", "Sudah punya penyedia", "Data salah"];
const TIDAK_JADI = ["Pembeli belum mau", "Harga atau anggaran", "Pilih yang lain", "Tidak ada kabar"];

export async function TabPembeli({ sejak }: { sejak: Date }) {
  const [antrean, jalan, selesai] = await Promise.all([
    daftarSimpulPembeli(["antrean"]),
    daftarSimpulPembeli(["dikejar", "dikenalkan"]),
    daftarSimpulPembeli(["deal", "gagal", "dilewati"]),
  ]);
  antrean.sort((x, y) => +(y.m.createdAt > sejak) - +(x.m.createdAt > sejak));
  const nBaru = antrean.filter((x) => x.m.createdAt > sejak).length;
  const kartu = (x: Awaited<ReturnType<typeof daftarSimpulPembeli>>[number], aksi: boolean) => {
    const { m, pembeli: b, penyedia: p } = x;
    const pesan = pesanKenalkan(b, p, m.kebutuhan);
    const ke = (status: string, label: string, utama = false) => <form action={ubahStatusSimpulPembeli.bind(null, m.id, status)}><button className={`btn sm${utama ? "" : " line"}`}>{label}</button></form>;
    const tutup = (status: string, label: string, alasan: string[]) => (
      <details className="lw">
        <summary className="btn sm gray">{label}</summary>
        <form action={ubahStatusSimpulPembeli.bind(null, m.id, status)} className="lwf">
          <span className="sub" style={{ flexBasis: "100%" }}>Kenapa? Pilih satu, kartu ini langsung ditutup.</span>
          {alasan.map((x) => <button key={x} name="alasan" value={x}>{x}</button>)}
        </form>
      </details>
    );
    return (
      <div className="card" key={m.id}>
        <b style={{ fontSize: 15 }}>{b.perusahaan} × {p.bisnis}</b>
        <p className="sub" style={{ marginTop: 3 }}>{m.alasan}</p>
        <div className="row" style={{ marginTop: 7, gap: 5 }}>
          {m.status === "antrean" && m.createdAt > sejak && <span className="tag baru">Baru</span>}
          <span className="tag">{b.nama}</span>
          <span className="tag n">{p.nama}</span>
          <span className="tag n">{LABEL[m.status]}</span>
        </div>
        <div className="row" style={{ marginTop: 10, gap: 6 }}>
          <Link prefetch={false} className="btn sm line" href={`/pembeli/${b.id}`}>Pembeli</Link>
          <Link prefetch={false} className="btn sm line" href={`/network/${p.id}`}>Penyedia</Link>
          {aksi && b.wa && <a className="btn sm wa" href={waUrl(b.wa, pesan)} target="_blank" rel="noreferrer">WhatsApp pembeli</a>}
        </div>
        <div className="row" style={{ marginTop: 8, gap: 6 }}>
          {m.status === "antrean" && ke("dikejar", "Pembeli sudah saya hubungi", true)}
          {m.status === "dikejar" && ke("dikenalkan", "Dia mau, sudah saya kenalkan", true)}
          {m.status === "dikenalkan" && <FormHasil id={`d-${m.id}`} label="Jadi deal" simpan="Simpan deal" garis contoh="Mis. kontrak 6 bulan mulai Februari" action={ubahStatusSimpulPembeli.bind(null, m.id, "deal")} />}
          {m.status === "antrean" && tutup("dilewati", "Tidak cocok", TIDAK_COCOK)}
          {["dikejar", "dikenalkan"].includes(m.status) && <FormHasil id={`g-${m.id}`} label="Tidak jadi" simpan="Simpan" alasan={TIDAK_JADI} contoh="Mis. sudah kontrak dengan vendor lain sampai Juni" action={ubahStatusSimpulPembeli.bind(null, m.id, "gagal")} />}
          {!aksi && ke("antrean", "Buka lagi")}
        </div>
        {m.alasanLewati && <p className="sub" style={{ marginTop: 6 }}>Alasan: {m.alasanLewati}</p>}
      </div>
    );
  };
  return (
    <>
      <p className="hint" style={{ marginTop: 8, maxWidth: 720 }}>Pembeli dari pool dipasangkan ke penyedia di Network sesuai kebutuhannya. Hubungi pembeli dulu, kenalkan ke penyedia setelah dia mau.</p>
      <p className="sub" style={{ marginTop: 6 }}>Alurnya: Usulan → Menunggu jawaban pembeli → Sudah dikenalkan → Jadi deal atau Tidak jadi.</p>
      <form action={cariSimpulPembeli} style={{ marginTop: 8 }}><button className="btn sm line">Cari usulan baru</button></form>
      <div className="sec">Usulan<span className="c">{antrean.length}</span>{nBaru > 0 && <span className="tag baru">{nBaru} baru</span>}</div>
      {antrean.length === 0 && <p className="empty-note">Belum ada usulan. Tambah pembeli di <Link prefetch={false} href="/pembeli">Pool pembeli</Link> atau tekan Cari usulan baru.</p>}
      <div className="pgrid">{antrean.map((x) => kartu(x, true))}</div>
      {jalan.length > 0 && <><div className="sec">Berjalan<span className="c">{jalan.length}</span></div><div className="pgrid">{jalan.map((x) => kartu(x, true))}</div></>}
      {selesai.length > 0 && <><div className="sec">Selesai<span className="c">{selesai.length}</span></div><div className="pgrid">{selesai.map((x) => kartu(x, false))}</div></>}
    </>
  );
}
