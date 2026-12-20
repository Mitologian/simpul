import Link from "next/link";
import { daftarSimpul, JALAN } from "@/lib/data";
import { setujuiSimpul } from "@/lib/aksi";
import { Pasangan, TombolLewati, JALUR } from "@/components/kartu";
import { rp } from "@/lib/format";

const TAHAP = ["japri", "grup", "bertemu", "proposal", "deal"];

export default async function SimpulPage() {
  const [antrean, berjalan] = await Promise.all([
    daftarSimpul({ status: ["antrean"] }),
    daftarSimpul({ status: [...JALAN, "deal"] }),
  ]);
  return (
    <>
      <h1>Simpul</h1>
      <p className="hint" style={{ marginTop: 8, maxWidth: 720 }}>AI mengajukan, Coach menyetujui. Japri dikirim ke pembeli dulu, lalu ke klien setelah pembeli mau.</p>
      <div className="sec">Antrean dari AI<span className="c">{antrean.length}</span></div>
      {antrean.length === 0 && <p className="empty-note">Antrean kosong. Simpul baru muncul setelah pencocokan berjalan.</p>}
      <div className="pgrid">
        {antrean.map(({ m, a, b, via }) => (
          <div className="card" key={m.id}>
            <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
              <Pasangan a={a.nama} b={b.nama} />
              <div className="sp">
                <b style={{ fontSize: 15 }}>{a.bisnis} × {b.bisnis}</b>
                <p className="sub" style={{ marginTop: 3 }}>{m.alasan}</p>
                <div className="row" style={{ marginTop: 7, gap: 5 }}>
                  <span className="tag">skor {m.skor}</span><span className="tag n">{JALUR[m.jalur] ?? m.jalur}</span>
                  {!b.kenalCoach && <span className="tag y">hasil riset</span>}
                  {via && <span className="tag n">lewat {via.nama}</span>}
                </div>
              </div>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <form action={setujuiSimpul.bind(null, m.id)}><button className="btn sm">Setujui & japri</button></form>
              <TombolLewati id={m.id} />
              <Link className="btn sm line" href={`/simpul/${m.id}`}>Detail</Link>
            </div>
          </div>
        ))}
      </div>
      <div className="sec">Intro berjalan<span className="c">{berjalan.length}</span></div>
      <div className="pgrid">
        {berjalan.map(({ m, a, b }) => {
          const k = TAHAP.indexOf(m.status);
          return (
            <Link className="card" key={m.id} href={`/simpul/${m.id}`} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="row" style={{ flexWrap: "nowrap" }}>
                <Pasangan a={a.nama} b={b.nama} />
                <div className="sp"><b>{a.bisnis} × {b.bisnis}</b>{m.nilai ? <div className="sub">{rp(m.nilai)}</div> : null}</div>
                <span className={`tag ${m.status === "deal" ? "g" : m.status === "japri" ? "y" : ""}`}>{m.status}</span>
              </div>
              <div style={{ display: "flex", gap: 4, marginTop: 10 }}>
                {TAHAP.map((t, i) => <i key={t} style={{ flex: 1, height: 5, borderRadius: 3, background: i <= k ? "var(--red)" : "var(--line)" }} />)}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
