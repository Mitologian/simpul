import Link from "next/link";
import { daftarSimpul, JALAN, simpulDisaring } from "@/lib/data";
import { setujuiSimpul } from "@/lib/aksi";
import { Pasangan, TombolLewati, JALUR, LABEL_STATUS } from "@/components/kartu";
import { inisial, rp } from "@/lib/format";
import { AWAL_DISARING } from "@/lib/tinjau-dasar";
import { bisaJawab } from "@/lib/koneksi-dasar";
import { daftarPeluang, kabarPeluang, sisaBelumDinilai } from "@/lib/peluang";
import { PELUANG_AKTIF, tahapPeluang } from "@/lib/tahap-peluang";
import { KartuPeluang } from "@/components/kartu-peluang";
import { SegarkanAI } from "@/components/segarkan-ai";
import { aiAktif } from "@/lib/ai";
import { isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { susunPowerTeam } from "@/lib/power-team";
import { TabPembeli } from "./tab-pembeli";
import { TandaiDilihat } from "@/components/tandai-dilihat";
import { bacaDilihat, jumlahBaru } from "@/lib/dilihat";
import { batasLabel, type JumlahBaru } from "@/lib/dilihat-dasar";

/** Kartu yang langsung digambar. Sisanya menyusul kalau diminta, supaya halaman ringan di HP. */
const MAKS_USULAN = 15;
const TAHAP = ["japri", "grup", "bertemu", "proposal", "deal"];

async function UntukCoach({ sejak, semuaUsulan, bukaArsip }: { sejak: Date; semuaUsulan: boolean; bukaArsip: boolean }) {
  const [semua, sisa] = await Promise.all([daftarPeluang([...PELUANG_AKTIF, "berhasil", "gagal", "dilewati"], 500), sisaBelumDinilai()]);
  const di = (...t: string[]) => semua.filter((d) => t.includes(tahapPeluang(d.x)));
  const jalan = di("ditawarkan"), usulan = di("baru").sort((a, b) => +(b.x.createdAt > sejak) - +(a.x.createdAt > sejak));
  const nBaru = usulan.filter((d) => d.x.createdAt > sejak).length;
  const arsip = di("berhasil", "gagal", "dilewati").sort((a, b) => b.x.updatedAt.getTime() - a.x.updatedAt.getTime());
  const kabar = await kabarPeluang(jalan.map((d) => d.x));
  const n = (t: string) => arsip.filter((d) => tahapPeluang(d.x) === t).length;
  return (
    <>
      <p className="hint" style={{ marginTop: 8, maxWidth: 720 }}>Siapa di network yang bisa jadi klien Coach, diajak kerja sama, atau membukakan pintu. Pilih Tawarkan atau Lewati. Yang ditawarkan lanjut ke 121, lalu Deal atau Loss.</p>
      <SegarkanAI aktif={aiAktif()} sisa={sisa} />
      {jalan.length > 0 && <>
        <div className="sec">Sedang ditawarkan<span className="c">{jalan.length}</span></div>
        <div className="pgrid">{jalan.map((d) => <KartuPeluang key={d.x.id} {...d} kabar={kabar.get(d.x.id)} />)}</div>
      </>}
      <div className="sec">Usulan<span className="c">{usulan.length}</span>{nBaru > 0 && <span className="tag baru">{nBaru} baru</span>}</div>
      {usulan.length === 0 && <p className="empty-note">Belum ada. Tekan Segarkan rekomendasi, atau tunggu kerja malam.</p>}
      <div className="pgrid">{(semuaUsulan ? usulan : usulan.slice(0, MAKS_USULAN)).map((d) => <KartuPeluang key={d.x.id} {...d} baru={d.x.createdAt > sejak} />)}</div>
      {!semuaUsulan && usulan.length > MAKS_USULAN && <Link prefetch={false} scroll={false} className="btn sm line" style={{ marginTop: 12 }} href="/simpul?lihat=semua">Lihat {usulan.length - MAKS_USULAN} usulan lainnya</Link>}
      {arsip.length > 0 && (
        <div id="arsip" style={{ marginTop: 20 }}>
          <Link prefetch={false} scroll={false} className="btn sm line" href={bukaArsip ? "/simpul" : "/simpul?lihat=arsip"} aria-expanded={bukaArsip}>{bukaArsip ? "Tutup arsip" : "Arsip"}: {n("berhasil")} deal, {n("gagal")} loss, {n("dilewati")} dilewati</Link>
          {bukaArsip && <div className="pgrid" style={{ marginTop: 10 }}>{arsip.slice(0, 60).map((d) => <KartuPeluang key={d.x.id} {...d} />)}</div>}
        </div>
      )}
    </>
  );
}

async function PowerTeam() {
  const profil = await db.select().from(s.profiles).where(isNull(s.profiles.dihapusAt));
  const tim = susunPowerTeam(profil.filter((p) => p.kenalCoach || p.klien));
  return (
    <>
      <p className="hint" style={{ marginTop: 8, maxWidth: 720 }}>Anggota network yang melayani pembeli yang sama di satu situasi, tanpa bersaing. Ajak mereka saling mengoper rujukan, atau buat acara bersama dengan Coach sebagai pengisi.</p>
      {tim.length === 0 && <p className="empty-note">Belum cukup data. Power team muncul kalau ada minimal dua anggota di satu situasi.</p>}
      {tim.map((t) => (
        <div className="card" key={t.kunci} style={{ marginTop: 12 }}>
          <b>{t.judul}</b>
          <p className="sub" style={{ marginTop: 2 }}>Pemicu: {t.pemicu}</p>
          <div className="row" style={{ marginTop: 8, gap: 6 }}>
            {t.anggota.map((p) => <Link key={p.id} className="tag n" href={`/network/${p.id}`} prefetch={false}>{p.nama} · {p.subIndustri ?? p.bisnis}</Link>)}
          </div>
          <p style={{ marginTop: 8, fontSize: 14 }}>Ide acara: {t.acara}</p>
        </div>
      ))}
    </>
  );
}

function Tab({ tab, baru }: { tab: string; baru: JumlahBaru }) {
  // Tab yang sedang dibuka tidak perlu angka: kartunya sendiri berlabel Baru.
  const angka = (t: keyof JumlahBaru) => tab !== t && baru[t] > 0 && <em aria-label={`${baru[t]} baru`}>{baru[t]}</em>;
  return (
    <div className="seg2" role="tablist">
      <Link prefetch={false} href="/simpul" scroll={false} className={tab === "coach" ? "on" : ""} role="tab" aria-selected={tab === "coach"}>Untuk Coach{angka("coach")}</Link>
      <Link prefetch={false} href="/simpul?tab=network" scroll={false} className={tab === "network" ? "on" : ""} role="tab" aria-selected={tab === "network"}>Antar network{angka("network")}</Link>
      <Link prefetch={false} href="/simpul?tab=tim" scroll={false} className={tab === "tim" ? "on" : ""} role="tab" aria-selected={tab === "tim"}>Tim</Link>
      <Link prefetch={false} href="/simpul?tab=pembeli" scroll={false} className={tab === "pembeli" ? "on" : ""} role="tab" aria-selected={tab === "pembeli"}>Pembeli{angka("pembeli")}</Link>
    </div>
  );
}

export default async function SimpulPage({ searchParams }: { searchParams: Promise<{ tab?: string; lihat?: string }> }) {
  const sp = await searchParams;
  const tab = sp.tab === "network" || sp.tab === "tim" || sp.tab === "pembeli" ? sp.tab : "coach";
  const kini = new Date();
  const [dilihat, baru] = await Promise.all([bacaDilihat(), jumlahBaru()]);
  const sejak = batasLabel(dilihat, tab === "tim" ? "coach" : tab, kini);
  const kepala = <><h1>Simpul</h1><Tab tab={tab} baru={baru} />{tab !== "tim" && <TandaiDilihat tab={tab} pada={kini.toISOString()} />}</>;
  if (tab === "coach") return <>{kepala}<UntukCoach sejak={sejak} semuaUsulan={sp.lihat === "semua"} bukaArsip={sp.lihat === "arsip"} /></>;
  if (tab === "pembeli") return <>{kepala}<TabPembeli sejak={sejak} /></>;
  if (tab === "tim") return <>{kepala}<PowerTeam /></>;
  const [antrean, berjalan, disaring, sisa] = await Promise.all([
    daftarSimpul({ status: ["antrean"] }),
    daftarSimpul({ status: [...JALAN, "deal"] }),
    simpulDisaring(),
    sisaBelumDinilai(),
  ]);
  antrean.sort((x, y) => +(y.m.createdAt > sejak) - +(x.m.createdAt > sejak));
  const nBaru = antrean.filter((x) => x.m.createdAt > sejak).length;
  const peta = new Map<string, { p: { id: string; nama: string }; usul: number; siap: number }>();
  const catat = (p: { id: string; nama: string }, k: "usul" | "siap") => { const x = peta.get(p.id) ?? { p, usul: 0, siap: 0 }; x[k]++; peta.set(p.id, x); };
  for (const { b } of antrean) catat(b, "usul");
  for (const { m, a, b } of berjalan) { if (bisaJawab(m, "b")) catat(b, "siap"); if (bisaJawab(m, "a")) catat(a, "siap"); }
  const perOrang = [...peta.values()].sort((x, y) => y.usul + y.siap - (x.usul + x.siap));
  return (
    <>
      {kepala}
      <p className="hint" style={{ marginTop: 8, maxWidth: 720 }}>Dua orang di network yang punya alasan bisnis untuk dikenalkan: satu butuh dan satu punya, satu bisa membukakan pintu, atau bisa saling merujuk. Coach yang memutuskan.</p>
      <p className="sub" style={{ marginTop: 6, maxWidth: 720 }}>Alurnya: Coach setuju → pesan berisi link kartu ke yang butuh dulu, dia geser kanan kalau tertarik atau kiri untuk melewati → kalau tertarik, link ke pihak satunya → dua-duanya tertarik, buat grup bertiga.</p>
      <SegarkanAI aktif={aiAktif()} sisa={sisa} />
      {perOrang.length > 0 && <>
        <div className="sec">Kirim per orang<span className="c">{perOrang.length}</span></div>
        <p className="sub" style={{ marginBottom: 6 }}>Beberapa simpul untuk orang yang sama dikirim sebagai satu link kartu.</p>
        {perOrang.slice(0, 12).map((x) => (
          <Link prefetch={false} className="li" key={x.p.id} href={`/network/${x.p.id}#koneksi`} style={{ textDecoration: "none", color: "inherit" }}>
            <div className="av">{inisial(x.p.nama)}</div>
            <div className="sp"><b>{x.p.nama}</b><span className="s">{[x.usul && `${x.usul} simpul cocok`, x.siap && `${x.siap} kartu menunggu jawabannya`].filter(Boolean).join(" · ")}</span></div>
            <span className="btn sm line">Pilih</span>
          </Link>
        ))}
      </>}
      <div className="sec">Usulan pasangan<span className="c">{antrean.length}</span>{nBaru > 0 && <span className="tag baru">{nBaru} baru</span>}</div>
      {antrean.length === 0 && <p className="empty-note">Belum ada pasangan baru. Pencocokan berjalan tiap malam.</p>}
      <div className="pgrid">
        {antrean.map(({ m, a, b, via }) => (
          <div className="card" key={m.id}>
            <Link className="kepala-kartu" href={`/simpul/${m.id}`} prefetch={false}>
              <Pasangan a={a.nama} b={b.nama} />
              <div className="sp">
                <b style={{ fontSize: 15 }}>{a.bisnis} × {b.bisnis}</b>
                <p className="sub" style={{ marginTop: 3 }}>{m.alasan}</p>
                <div className="row" style={{ marginTop: 7, gap: 5 }}>
                  {m.createdAt > sejak && <span className="tag baru">Baru</span>}<span className="tag">skor {m.skor}</span><span className="tag n">{JALUR[m.jalur] ?? m.jalur}</span>
                  {!b.kenalCoach && <span className="tag y">hasil riset</span>}
                  {via && <span className="tag n">lewat {via.nama}</span>}
                </div>
              </div>
            </Link>
            <div className="row" style={{ marginTop: 12 }}>
              <form action={setujuiSimpul.bind(null, m.id)}><button className="btn sm">Setuju, siapkan pesan</button></form>
              <TombolLewati id={m.id} />
              <Link prefetch={false} className="btn sm line" href={`/simpul/${m.id}`}>Detail</Link>
            </div>
          </div>
        ))}
      </div>
      <div className="sec">Sedang dikenalkan<span className="c">{berjalan.length}</span></div>
      <div className="pgrid">
        {berjalan.map(({ m, a, b }) => {
          const k = TAHAP.indexOf(m.status);
          return (
            <Link prefetch={false} className="card" key={m.id} href={`/simpul/${m.id}`} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="row" style={{ flexWrap: "nowrap" }}>
                <Pasangan a={a.nama} b={b.nama} />
                <div className="sp"><b>{a.bisnis} × {b.bisnis}</b>{m.nilai ? <div className="sub">{rp(m.nilai)}</div> : null}</div>
                <span className={`tag ${m.status === "deal" ? "g" : m.status === "japri" ? "y" : ""}`}>{LABEL_STATUS[m.status] ?? m.status}</span>
              </div>
              <div style={{ display: "flex", gap: 4, marginTop: 10 }}>
                {TAHAP.map((t, i) => <i key={t} style={{ flex: 1, height: 5, borderRadius: 3, background: i <= k ? "var(--red)" : "var(--line)" }} />)}
              </div>
            </Link>
          );
        })}
      </div>
      {disaring.length > 0 && (
        <details style={{ marginTop: 20 }}>
          <summary className="btn sm line" style={{ display: "inline-flex" }}>Disaring otomatis, {disaring.length} terakhir</summary>
          <p className="sub" style={{ margin: "10px 0" }}>Pasangan yang buktinya kurang kuat. Buka kalau Coach merasa ada yang sebenarnya cocok.</p>
          {disaring.map(({ m, a, b }) => (
            <Link className="li" key={m.id} href={`/simpul/${m.id}`} prefetch={false} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="sp"><b>{a.bisnis} × {b.bisnis}</b><span className="s">{m.alasanLewati?.replace(AWAL_DISARING, "")}</span></div>
            </Link>
          ))}
        </details>
      )}
    </>
  );
}
