import Link from "next/link";
import { ringkasan, daftarSimpul, introMenunggu, feeBelumMasuk, jadwalMendatang, chatTampil, kabarTerbaru, kolomKosong, JALAN } from "@/lib/data";
import { chatBaru, kirimPesan } from "@/lib/chat";
import { LANGKAH_LAMA, MAKS_LAMA, jumlahLama } from "@/lib/chat-dasar";
import { FormTanya } from "@/components/form-tanya";
import { Lompat } from "@/components/lompat";
import { Ring } from "@/components/ikon";
import { FEE_AKTIF } from "@/lib/fitur";
import { KartuSimpulBaru, KartuMenunggu, KartuFee, LABEL_STATUS, Pasangan } from "@/components/kartu";
import { tgl, tglPanjang, jadwal as fmtJadwal, depan, inisial, hariIni, waUrl } from "@/lib/format";

const TANYA = ["Siapa yang belum jawab intro?", "Siapa yang cocok untuk pebisnis lampu?", "Siapa yang kenal HRD di Astra?", "Target 121 minggu ini?"];
const MAKS_MENUNGGU = 3;

/** Halaman utama: tab Ringkasan (kabar dan yang perlu diputuskan) dan tab Chat asisten. */
export default async function Asisten({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const chat = sp.tab === "chat";
  return (
    <div className="aw">
      <div className="amain">
        <nav className="seg2" aria-label="Bagian Asisten" style={{ marginTop: 0 }}>
          <Link href="/" className={chat ? "" : "on"} aria-current={chat ? undefined : "page"}>Ringkasan</Link>
          <Link href="/?tab=chat" className={chat ? "on" : ""} aria-current={chat ? "page" : undefined}>Chat asisten</Link>
        </nav>
        {chat ? <TabChat lama={jumlahLama(sp.lama)} /> : <TabRingkasan />}
      </div>
      <Samping />
    </div>
  );
}

async function TabChat({ lama }: { lama: number }) {
  const { tampil, adaLama } = await chatTampil(lama);
  return (
    <>
      <div className="row" style={{ marginTop: 14 }}>
        <h1 className="sp">Chat asisten</h1>
        {tampil.length > 0 && <form action={chatBaru}><button className="btn sm line" data-kabar="Chat baru dimulai">Chat baru</button></form>}
      </div>
      <div className="chatl isi" aria-live="polite">
        {adaLama && lama < MAKS_LAMA && <Link className="btn sm gray" style={{ alignSelf: "center" }} scroll={false} href={`/?tab=chat&lama=${lama + LANGKAH_LAMA}`}>Lihat chat lama</Link>}
        {tampil.length === 0 && <div className="bub">Mau cek apa, Coach? Tanya soal Network, simpul, atau 121. Bisa juga lampirkan file.</div>}
        {tampil.flatMap((c, i) => [
          (i === 0 || hariIni(c.createdAt) !== hariIni(tampil[i - 1].createdAt)) && hariIni(c.createdAt) !== hariIni() && <div key={`t${c.id}`} className="harich">{tgl(c.createdAt)}</div>,
          <div key={c.id} id={`c-${c.id}`} className={`bub ${c.peran === "coach" ? "me" : ""}`} style={{ whiteSpace: "pre-line" }}>{c.isi}{c.lampiran && <span className="att">Lampiran: {c.lampiran.nama}</span>}</div>,
        ])}
      </div>
      <Lompat pesan={tampil.at(-1)?.id ?? ""} awal={tampil[0]?.id} />
      <form action={kirimPesan} className="qchips">
        {TANYA.map((q) => <button key={q} data-kabar="" name="isi" value={q}>{q}</button>)}
      </form>
      <FormTanya />
    </>
  );
}

async function TabRingkasan() {
  const [r, antrean, menunggu, fee, jadwal, { pagi, bni, kabar }] = await Promise.all([
    ringkasan(), daftarSimpul({ status: ["antrean"] }), introMenunggu(), feeBelumMasuk(), jadwalMendatang(1), kabarTerbaru(),
  ]);
  const top = antrean.slice(0, 3);
  const n = antrean.length + menunggu.length + (FEE_AKTIF ? fee.length : 0);
  const berikut = jadwal[0];
  const kosong = berikut ? kolomKosong(berikut.p) : [];
  const sisa = [antrean.length > top.length && `${antrean.length - top.length} simpul`, menunggu.length > MAKS_MENUNGGU && `${menunggu.length - MAKS_MENUNGGU} intro`].filter(Boolean).join(" dan ");

  return (
    <>
      <div className="row" style={{ marginTop: 14 }}><div><div className="date">{tglPanjang(new Date())}</div><h1>Halo, Coach</h1></div></div>
      <Link className="astrip" href="/121" aria-label="Lihat 121 dan angka lengkap">
        <Ring n={r.minggu121} />
        <div className="s3">
          <div><b>{r.antrean}</b>simpul baru</div>
          <div><b>{r.introJalan}</b>intro jalan</div>
        </div>
      </Link>

      <div className="chatl">
        {pagi && <div className="bub" style={{ whiteSpace: "pre-line" }}><div className="who">Laporan pagi</div>{pagi.isi}</div>}

        {kabar.length > 0 && (
          <div className="bub">
            <div className="who">Kabar terbaru</div>
            <ul className="kabar">{kabar.map((k) => <li key={k.id}><span className="date">{fmtJadwal(k.createdAt)}</span>{k.isi}</li>)}</ul>
          </div>
        )}

        {berikut && (
          <>
            <div className="bub">
              <div className="who">Persiapan 121</div>
              {fmtJadwal(berikut.j.mulai)} ada 121 dengan <b>{berikut.p.nama}</b>{berikut.j.tempat ? ` di ${berikut.j.tempat}` : ""}.
              {kosong.length ? ` Yang belum kita tahu: ${kosong.slice(0, 4).join(", ").toLowerCase()}.` : " Profilnya sudah lengkap."}
            </div>
            <div className="acard">
              <div className="row">
                {berikut.p.wa && <a className="btn sm wa" target="_blank" rel="noopener" href={waUrl(berikut.p.wa, `Halo ${depan(berikut.p.nama)}, mengingatkan 121 kita ${fmtJadwal(berikut.j.mulai)}${berikut.j.tempat ? " di " + berikut.j.tempat : ""}. Sampai ketemu!`)}>Kirim pengingat</a>}
                <Link className="btn sm line" href={`/catat?p=${berikut.p.id}&cara=dia`}>Kirim link isi sendiri</Link>
                <Link className="btn sm gray" href={`/network/${berikut.p.id}/sesi`}>Catat 121</Link>
              </div>
            </div>
          </>
        )}

        {bni && <details className="bub"><summary><b>Bahan BNI minggu ini</b></summary><div style={{ whiteSpace: "pre-line", marginTop: 8 }}>{bni.isi}</div></details>}

        <div className="bub">
          <div className="who">Perlu diputuskan</div>
          {n ? `Ada ${n} hal yang perlu Coach putuskan.` : "Belum ada yang perlu Coach putuskan. Simpul baru muncul setelah pencocokan berjalan."}
        </div>
        {top.map((x) => <KartuSimpulBaru key={x.m.id} r={x} />)}
        {menunggu.slice(0, MAKS_MENUNGGU).map((x) => <KartuMenunggu key={x.m.id} r={x} />)}
        {FEE_AKTIF && fee.map((x) => <KartuFee key={x.m.id} r={x} />)}
        {sisa && <Link className="btn sm line" style={{ alignSelf: "flex-start" }} href="/simpul?tab=network">Lihat {sisa} lainnya</Link>}
      </div>
      <Lompat />
    </>
  );
}

/** Kolom samping di layar lebar. */
async function Samping() {
  const [r, jadwal, jalan] = await Promise.all([ringkasan(), jadwalMendatang(6), daftarSimpul({ status: [...JALAN] })]);
  return (
    <aside className="aside desk">
      <div className="card">
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <Ring n={r.minggu121} fg="#c8102e" bg="#f1eded" tx="currentColor" size={64} />
          <div><b>121 minggu ini</b><div className="sub">target 4 · {jadwal.length} terjadwal</div></div>
        </div>
        {jadwal.map(({ j, p }) => (
          <div className="mini" key={j.id}><div className="av g">{inisial(p.nama)}</div><div className="sp"><b>{p.nama}</b><div className="sub">{fmtJadwal(j.mulai)}</div></div></div>
        ))}
        <Link href="/121" className="small">Buka 121</Link>
      </div>
      <div className="card">
        <b>Intro berjalan</b>
        {jalan.length === 0 && <p className="sub">Belum ada.</p>}
        {jalan.map(({ m, a, b }) => (
          <Link className="mini" key={m.id} href={`/simpul/${m.id}`}>
            <Pasangan a={a.nama} b={b.nama} /><div className="sp"><b>{a.bisnis} × {b.bisnis}</b></div><span className={`tag ${m.status === "japri" ? "y" : ""}`}>{LABEL_STATUS[m.status] ?? m.status}</span>
          </Link>
        ))}
        <Link href="/simpul" className="small">Semua simpul</Link>
      </div>
    </aside>
  );
}
