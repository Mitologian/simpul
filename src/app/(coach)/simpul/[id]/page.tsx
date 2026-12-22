import { nilaiFee } from "@/lib/catat";
import { FEE_AKTIF } from "@/lib/fitur";
import { saranFee } from "@/lib/cocok";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { satuSimpul } from "@/lib/data";
import { catatJawaban, perpanjangLink, setujuiSimpul, bukaJapriPenjual, grupDibuat, ubahHasil, feeMasuk } from "@/lib/aksi";
import { TombolLewati, JALUR } from "@/components/kartu";
import { alasanUntuk, drafKenalan } from "@/lib/pesan-simpul";
import { depan, rp, tgl, waUrl } from "@/lib/format";

const LANGKAH = ["Coach setuju", "Tanya keduanya", "Buat grup", "Hasil"];
const langkahKe = (st: string) => (st === "antrean" ? 0 : st === "japri" ? 1 : st === "grup" ? 2 : 3);

export default async function DetailSimpul({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await satuSimpul(id);
  if (!r) notFound();
  const { m, a, b, via } = r;
  const links = await db.select().from(s.links).where(and(eq(s.links.matchId, id), eq(s.links.jenis, "optin")));
  const jejak = await db.select().from(s.jejak).where(and(eq(s.jejak.refId, id), eq(s.jejak.profileId, m.aId))).orderBy(asc(s.jejak.createdAt));
  const app = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const url = (sisi: string) => { const l = links.find((x) => x.sisi === sisi); return l ? `${app}/o/${l.token}` : null; };
  const step = langkahKe(m.status);
  const jawab = (v: string) => (v === "mau" ? <span className="tag g">Mau kenalan</span> : v === "tidak" ? <span className="tag y">Belum mau</span> : <span className="tag n">Belum jawab</span>);

  // Banyak orang membalas di WhatsApp tanpa membuka link, jadi Coach bisa mencatat jawabannya.
  const manual = (sisi: "a" | "b", nama: string) => {
    const l = links.find((x) => x.sisi === sisi);
    return (
      <>
        {l && !l.dipakaiAt && l.kedaluwarsaAt < new Date() && <form action={perpanjangLink.bind(null, l.token)} className="row" style={{ marginTop: 8 }}><span className="tag y">Link kedaluwarsa</span><button className="btn sm line">Aktifkan lagi 7 hari</button></form>}
        <div className="row" style={{ marginTop: 8, gap: 6 }}>
          <span className="sub" style={{ flexBasis: "100%" }}>{nama} menjawab langsung di WhatsApp? Catat di sini:</span>
          <form action={catatJawaban.bind(null, m.id, sisi, "mau")}><button className="btn sm line">{nama} mau</button></form>
          <form action={catatJawaban.bind(null, m.id, sisi, "tidak")}><button className="btn sm gray">{nama} belum mau</button></form>
        </div>
      </>
    );
  };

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
            <form action={setujuiSimpul.bind(null, m.id)}><button className="btn">Setuju, siapkan pesan</button></form>
            <TombolLewati id={m.id} />
          </div>
        </>
      )}

      {m.status === "japri" && (
        <>
          <p className="hint" style={{ marginTop: 14 }}>Pembeli dulu: kirim ke {depan(b.nama)}. Setelah dia mau, baru kirim ke {depan(a.nama)}.</p>
          <div className="lab">Pesan ke {depan(b.nama)}<span className="sp" />{jawab(m.jawabB)}</div>
          {url("b") ? (
            <>
              <div className="wa">{drafKenalan("b", depan(b.nama), depan(a.nama), a.bisnis, alasanUntuk("b", m.jalur, a, b), url("b")!)}</div>
              {b.wa ? <a className="btn wa sm" target="_blank" rel="noopener" href={waUrl(b.wa, drafKenalan("b", depan(b.nama), depan(a.nama), a.bisnis, alasanUntuk("b", m.jalur, a, b), url("b")!))}>Kirim dari WhatsApp</a>
                : <p className="sub"><span className="tag y">Nomor belum ada</span> {via ? `Minta ${via.nama} mengenalkan dulu.` : "Lengkapi nomor di profil."}</p>}
            </>
          ) : <p className="sub">Link belum dibuat.</p>}
          {m.jawabB === "belum" && manual("b", depan(b.nama))}
          <div className="lab" style={{ marginTop: 18 }}>Pesan ke {depan(a.nama)}<span className="sp" />{jawab(m.jawabA)}</div>
          {m.jawabB !== "mau" ? (
            <p className="sub">Draf terbuka setelah {depan(b.nama)} menjawab mau.</p>
          ) : url("a") ? (
            <>
              <div className="wa">{drafKenalan("a", depan(a.nama), depan(b.nama), b.bisnis, alasanUntuk("a", m.jalur, a, b), url("a")!)}</div>
              {a.wa && <a className="btn wa sm" target="_blank" rel="noopener" href={waUrl(a.wa, drafKenalan("a", depan(a.nama), depan(b.nama), b.bisnis, alasanUntuk("a", m.jalur, a, b), url("a")!))}>Kirim dari WhatsApp</a>}
              {m.jawabA === "belum" && manual("a", depan(a.nama))}
            </>
          ) : (
            <form action={bukaJapriPenjual.bind(null, m.id)}><button className="btn sm">Siapkan pesan ke {depan(a.nama)}</button></form>
          )}
          <p className="sub" style={{ marginTop: 14 }}>Kalau dia menjawab lewat link, jawabannya masuk otomatis. Isi link: kartu profil singkat, geser kanan mau, geser kiri belum.</p>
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
        <p className="hint" style={{ marginTop: 14 }}>Ditutup. {m.alasanLewati}</p>
      )}

      {["bertemu", "proposal", "deal"].includes(m.status) && (
        <>
          <div className="lab">Bagaimana hasilnya?</div>
          <form action={ubahHasil} className="row">
            <input type="hidden" name="id" value={m.id} />
            <label className="sub" htmlFor="nilai" style={{ flexBasis: "100%" }}>Nilai dalam Rp juta untuk proposal atau deal, boleh kosong</label>
            <input id="nilai" name="nilai" type="text" inputMode="numeric" defaultValue={m.nilai ? m.nilai / 1e6 : ""} style={{ maxWidth: 180 }} />
            <label className="sub" htmlFor="penjelasan" style={{ flexBasis: "100%" }}>Penjelasan (opsional)</label>
            <textarea id="penjelasan" name="penjelasan" rows={3} maxLength={2000} placeholder="Bagaimana jadinya, atau kenapa tidak jadi" style={{ flexBasis: "100%" }} />
            <span className="sub" style={{ flexBasis: "100%" }}>Lalu pilih hasilnya:</span>
            {["bertemu", "proposal", "deal", "gagal"].map((st) => (
              <button key={st} name="status" value={st} className={`btn sm ${m.status === st ? "" : st === "gagal" ? "gray" : "line"}`}>{({ bertemu: "Sudah dikenalkan", proposal: "Sudah kirim proposal", deal: "Jadi deal", gagal: "Tidak jadi" } as Record<string, string>)[st]}</button>
            ))}
          </form>
          {FEE_AKTIF && m.status === "deal" && (
            <div className="row" style={{ marginTop: 12 }}>
              <span>Fee {m.feeRupiah ? "tetap" : `${Number(m.feePersen ?? 10)}%`}: <b>{rp(nilaiFee(m))}</b></span>
              {m.feeStatus === "masuk" ? <span className="tag g">Fee sudah masuk</span> : <form action={feeMasuk.bind(null, m.id)}><button className="btn sm gray">Tandai fee masuk</button></form>}
            </div>
          )}
        </>
      )}
      {jejak.length > 0 && <>
        <div className="lab" style={{ marginTop: 20 }}>Riwayat perkenalan ini</div>
        <ol className="jejak">{jejak.map((x) => <li key={x.id} className="simpul"><b>{x.judul}</b><span className="s">{tgl(x.createdAt)} · tercatat di profil {depan(a.nama)} dan {depan(b.nama)}</span>{x.teks && <p>{x.teks}</p>}</li>)}</ol>
      </>}
    </div>
  );
}
