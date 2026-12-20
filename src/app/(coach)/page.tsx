import Link from "next/link";
import { ringkasan, daftarSimpul, introMenunggu, feeBelumMasuk, jadwalMendatang, chatTerakhir, kolomKosong, JALAN } from "@/lib/data";
import { kirimPesan } from "@/lib/chat";
import { TombolKirim } from "@/components/kirim";
import { Ring, Ikon } from "@/components/ikon";
import { KartuSimpulBaru, KartuMenunggu, KartuFee, Pasangan } from "@/components/kartu";
import { rp, tglPanjang, jadwal as fmtJadwal, depan, inisial, waUrl } from "@/lib/format";

const TANYA = ["Siapa yang belum jawab intro?", "Siapa yang cocok untuk pebisnis lampu?", "Siapa yang kenal HRD di Astra?", "Target 121 minggu ini?"];

export default async function Asisten() {
  const [r, antrean, menunggu, fee, jadwal, chat, jalan] = await Promise.all([
    ringkasan(), daftarSimpul({ status: ["antrean"] }), introMenunggu(), feeBelumMasuk(), jadwalMendatang(6), chatTerakhir(), daftarSimpul({ status: [...JALAN] }),
  ]);
  const top = antrean.slice(0, 3);
  const n = top.length + menunggu.length + fee.length;
  const berikut = jadwal[0];
  const kosong = berikut ? kolomKosong(berikut.p) : [];

  return (
    <div className="aw">
      <div className="amain">
        <div className="row"><div><div className="date">{tglPanjang(new Date())}</div><h1>Halo, Coach</h1></div></div>
        <Link className="astrip" href="/121" aria-label="Lihat 121 dan angka lengkap">
          <Ring n={r.minggu121} />
          <div className="s3">
            <div><b>{r.antrean}</b>simpul baru</div>
            <div><b>{r.introJalan}</b>intro jalan</div>
            <div><b>{r.feeBelum ? rp(r.feeBelum) : "0"}</b>fee belum masuk</div>
          </div>
        </Link>

        <div className="chatl" aria-live="polite">
          <div className="bub">
            <div className="who">Asisten · laporan hari ini</div>
            {n ? `Ada ${n} hal yang perlu Coach putuskan.` : "Belum ada yang perlu Coach putuskan. Simpul baru muncul setelah pencocokan berjalan."}
            {antrean.length > top.length && <> Masih ada {antrean.length - top.length} simpul lain di <Link href="/simpul">antrean</Link>.</>}
          </div>
          {top.map((x) => <KartuSimpulBaru key={x.m.id} r={x} />)}
          {menunggu.map((x) => <KartuMenunggu key={x.m.id} r={x} />)}
          {fee.map((x) => <KartuFee key={x.m.id} r={x} />)}

          {berikut && (
            <>
              <div className="bub">
                <div className="who">Asisten · persiapan 121</div>
                {fmtJadwal(berikut.j.mulai)} ada 121 dengan <b>{berikut.p.nama}</b>{berikut.j.tempat ? ` di ${berikut.j.tempat}` : ""}.
                {kosong.length ? ` Yang belum kita tahu: ${kosong.slice(0, 4).join(", ").toLowerCase()}.` : " Profilnya sudah lengkap."}
              </div>
              <div className="acard">
                <div className="row">
                  {berikut.p.wa && <a className="btn sm wa" target="_blank" rel="noopener" href={waUrl(berikut.p.wa, `Halo ${depan(berikut.p.nama)}, mengingatkan 121 kita ${fmtJadwal(berikut.j.mulai)}${berikut.j.tempat ? " di " + berikut.j.tempat : ""}. Sampai ketemu!`)}>Kirim pengingat</a>}
                  <Link className="btn sm line" href={`/catat?p=${berikut.p.id}&cara=dia`}>Kirim link isi sendiri</Link>
                  <Link className="btn sm gray" href={`/catat?p=${berikut.p.id}`}>Catat 121</Link>
                </div>
              </div>
            </>
          )}

          {chat.map((c) => <div key={c.id} className={`bub ${c.peran === "coach" ? "me" : ""}`} style={{ whiteSpace: "pre-line" }}>{c.jenis === "laporan_pagi" && <div className="who">Asisten · laporan pagi</div>}{c.isi}</div>)}
        </div>

        <form action={kirimPesan} className="qchips">
          {TANYA.map((q) => <button key={q} name="isi" value={q}>{q}</button>)}
        </form>
        <form action={kirimPesan} className="inbar">
          <input type="text" name="isi" placeholder="Tanya atau perintah…" aria-label="Tanya asisten" autoComplete="off" required />
          <Link className="ib" href="/catat?mode=tanya" aria-label="Tanya dengan suara"><Ikon n="mic" /></Link>
          <TombolKirim />
        </form>
      </div>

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
              <Pasangan a={a.nama} b={b.nama} /><div className="sp"><b>{a.bisnis} × {b.bisnis}</b></div><span className={`tag ${m.status === "japri" ? "y" : ""}`}>{m.status}</span>
            </Link>
          ))}
          <Link href="/simpul" className="small">Semua simpul</Link>
        </div>
      </aside>
    </div>
  );
}
