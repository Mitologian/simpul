import { nilaiFee } from "@/lib/catat";
import { FEE_AKTIF } from "@/lib/fitur";
import { saranFee } from "@/lib/cocok";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { satuSimpul } from "@/lib/data";
import { setujuiSimpul, bukaJapriPenjual, grupDibuat, ubahHasil, feeMasuk } from "@/lib/aksi";
import { TombolLewati, JALUR } from "@/components/kartu";
import { depan, rp, waUrl } from "@/lib/format";

const LANGKAH = ["Setujui", "Japri", "Grup", "Hasil"];
const langkahKe = (st: string) => (st === "antrean" ? 0 : st === "japri" ? 1 : st === "grup" ? 2 : 3);

function draf(nama: string, lain: string, bisnisLain: string, alasan: string, url: string) {
  return `Halo ${nama}, saya ingin mengenalkan Anda dengan ${lain} dari ${bisnisLain}. ${alasan}\n\nKalau berkenan, lihat profil singkatnya dan pilih mau kenalan atau tidak:\n${url}\n\nSalam, Dedy`;
}

export default async function DetailSimpul({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await satuSimpul(id);
  if (!r) notFound();
  const { m, a, b, via } = r;
  const links = await db.select().from(s.links).where(and(eq(s.links.matchId, id), eq(s.links.jenis, "optin")));
  const app = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const url = (sisi: string) => { const l = links.find((x) => x.sisi === sisi); return l ? `${app}/o/${l.token}` : null; };
  const step = langkahKe(m.status);
  const jawab = (v: string) => (v === "mau" ? <span className="tag g">Mau kenalan</span> : v === "tidak" ? <span className="tag y">Lewati</span> : <span className="tag n">Belum jawab</span>);

  return (
    <div style={{ maxWidth: 760 }}>
      <Link href="/simpul" className="small">← Simpul</Link>
      <h1 style={{ marginTop: 8 }}>{a.bisnis} × {b.bisnis}</h1>
      <div className="steps" style={{ marginTop: 14 }}>
        {LANGKAH.map((l, i) => <span key={l} className={i < step ? "d" : i === step ? "n" : ""}>{i + 1}. {l}</span>)}
      </div>
      <div className="row" style={{ marginBottom: 8 }}>
        <span className="tag">skor {m.skor}</span><span className="tag n">{JALUR[m.jalur] ?? m.jalur}</span>
        {a.klien && <span className="tag g">klien: {a.bisnis}</span>}
      </div>
      <p>{m.alasan}</p>
      {m.peluang && <p className="sub" style={{ marginTop: 6 }}>Peluang: {m.peluang}</p>}
      {FEE_AKTIF && a.klien && ["antrean", "deal"].includes(m.status) && <p className="sub" style={{ marginTop: 6 }}>Fee: {saranFee(m)}</p>}

      {m.status === "antrean" && (
        <>
          <dl className="kv" style={{ marginTop: 14 }}>
            <dt>{depan(a.nama)}</dt><dd>{a.produk ?? "-"}</dd>
            <dt>{depan(b.nama)}</dt><dd>{b.produk ?? "-"}</dd>
            {via && <><dt>Jalur hangat</dt><dd>Lewat {via.nama}</dd></>}
          </dl>
          <div className="row" style={{ marginTop: 18 }}>
            <form action={setujuiSimpul.bind(null, m.id)}><button className="btn">Setujui & japri</button></form>
            <TombolLewati id={m.id} />
          </div>
        </>
      )}

      {m.status === "japri" && (
        <>
          <p className="hint" style={{ marginTop: 14 }}>Pembeli dulu: kirim ke {depan(b.nama)}. Setelah dia mau, baru kirim ke {depan(a.nama)}.</p>
          <div className="lab">Japri ke {depan(b.nama)}<span className="sp" />{jawab(m.jawabB)}</div>
          {url("b") ? (
            <>
              <div className="wa">{draf(depan(b.nama), depan(a.nama), a.bisnis, m.alasan, url("b")!)}</div>
              {b.wa ? <a className="btn wa sm" target="_blank" rel="noopener" href={waUrl(b.wa, draf(depan(b.nama), depan(a.nama), a.bisnis, m.alasan, url("b")!))}>Kirim dari WhatsApp</a>
                : <p className="sub"><span className="tag y">Nomor belum ada</span> {via ? `Minta ${via.nama} mengenalkan dulu.` : "Lengkapi nomor di profil."}</p>}
            </>
          ) : <p className="sub">Link belum dibuat.</p>}
          <div className="lab" style={{ marginTop: 18 }}>Japri ke {depan(a.nama)}<span className="sp" />{jawab(m.jawabA)}</div>
          {m.jawabB !== "mau" ? (
            <p className="sub">Draf terbuka setelah {depan(b.nama)} menjawab mau.</p>
          ) : url("a") ? (
            <>
              <div className="wa">{draf(depan(a.nama), depan(b.nama), b.bisnis, m.alasan, url("a")!)}</div>
              {a.wa && <a className="btn wa sm" target="_blank" rel="noopener" href={waUrl(a.wa, draf(depan(a.nama), depan(b.nama), b.bisnis, m.alasan, url("a")!))}>Kirim dari WhatsApp</a>}
            </>
          ) : (
            <form action={bukaJapriPenjual.bind(null, m.id)}><button className="btn sm">Siapkan japri ke {depan(a.nama)}</button></form>
          )}
          <p className="sub" style={{ marginTop: 14 }}>Jawaban masuk otomatis saat user membuka link dan memilih.</p>
        </>
      )}

      {m.status === "grup" && (
        <>
          <div className="lab">Keduanya mau. Buat grup bertiga</div>
          <div className="wa">{`Halo ${depan(a.nama)} dan ${depan(b.nama)}, terima kasih sudah bersedia kenalan. ${depan(a.nama)} dari ${a.bisnis}, ${depan(b.nama)} dari ${b.bisnis}. Silakan lanjut di sini, saya bantu kalau perlu.`}</div>
          <form action={grupDibuat.bind(null, m.id)}><button className="btn sm">Grup sudah dibuat</button></form>
          <p className="sub" style={{ marginTop: 8 }}>Dua minggu kemudian asisten menanyakan hasilnya.</p>
        </>
      )}

      {m.status === "dilewati" && (
        <p className="hint" style={{ marginTop: 14 }}>Dilewati. {m.alasanLewati}</p>
      )}

      {["bertemu", "proposal", "deal"].includes(m.status) && (
        <>
          <div className="lab">Hasil intro</div>
          <form action={ubahHasil} className="row">
            <input type="hidden" name="id" value={m.id} />
            {["bertemu", "proposal", "deal", "gagal"].map((st) => (
              <button key={st} name="status" value={st} className={`btn sm ${m.status === st ? "" : st === "gagal" ? "gray" : "line"}`}>{st[0].toUpperCase() + st.slice(1)}</button>
            ))}
            <label className="sub" htmlFor="nilai" style={{ flexBasis: "100%" }}>Nilai (Rp juta), isi sebelum memilih proposal atau deal</label>
            <input id="nilai" name="nilai" type="text" inputMode="numeric" defaultValue={m.nilai ? m.nilai / 1e6 : ""} style={{ maxWidth: 180 }} />
          </form>
          {FEE_AKTIF && m.status === "deal" && (
            <div className="row" style={{ marginTop: 12 }}>
              <span>Fee {m.feeRupiah ? "tetap" : `${Number(m.feePersen ?? 10)}%`}: <b>{rp(nilaiFee(m))}</b></span>
              {m.feeStatus === "masuk" ? <span className="tag g">Fee sudah masuk</span> : <form action={feeMasuk.bind(null, m.id)}><button className="btn sm gray">Tandai fee masuk</button></form>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
