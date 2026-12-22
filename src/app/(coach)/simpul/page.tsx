import Link from "next/link";
import { daftarSimpul, JALAN } from "@/lib/data";
import { setujuiSimpul } from "@/lib/aksi";
import { Pasangan, TombolLewati, JALUR } from "@/components/kartu";
import { rp } from "@/lib/format";
import { daftarPeluang, sisaBelumDinilai } from "@/lib/peluang";
import { JENIS_PELUANG, type JenisPeluang } from "@/lib/peluang-dasar";
import { ALASAN_LEWATI } from "@/lib/panduan-peluang";
import { cariPeluangSekarang, ubahStatusPeluang } from "@/lib/aksi-peluang";
import { aiAktif } from "@/lib/ai";
import { isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { susunPowerTeam } from "@/lib/power-team";
import { TabPembeli } from "./tab-pembeli";

const TAHAP = ["japri", "grup", "bertemu", "proposal", "deal"];

function KartuPeluang({ x, p }: Awaited<ReturnType<typeof daftarPeluang>>[number]) {
  return (
    <div className="card">
      <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
        <div className="sp">
          <Link href={`/network/${p.id}`} prefetch={false} style={{ color: "inherit" }}><b style={{ fontSize: 15 }}>{p.nama}</b></Link>
          <span className="sub"> · {p.bisnis}</span>
          <div style={{ marginTop: 4 }}><b>{x.produk}</b></div>
          <p className="sub" style={{ marginTop: 3 }}>{x.alasan}</p>
          {x.langkah && <p style={{ marginTop: 6, fontSize: 14 }}>Langkah: {x.langkah}</p>}
          <div className="row" style={{ marginTop: 7, gap: 5 }}>
            <span className="tag">skor {x.skor}</span><span className="tag n">{JENIS_PELUANG[x.jenis as JenisPeluang] ?? x.jenis}</span>
            {x.status === "dikejar" && <span className="tag y">dikejar</span>}
          </div>
        </div>
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        {x.status !== "dikejar" && <form action={ubahStatusPeluang.bind(null, x.id, "dikejar")}><button className="btn sm">Kejar</button></form>}
        {x.status === "dikejar" && <form action={ubahStatusPeluang.bind(null, x.id, "berhasil")}><button className="btn sm">Berhasil</button></form>}
        <form action={ubahStatusPeluang.bind(null, x.id, "dilewati")} className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
          <select name="alasan" aria-label="Alasan lewati" defaultValue="" style={{ minHeight: 38, padding: "6px 8px", fontSize: 13, maxWidth: 170 }}>
            <option value="">Alasan (opsional)</option>
            {ALASAN_LEWATI.map((a) => <option key={a}>{a}</option>)}
          </select>
          <button className="btn sm line">Lewati</button>
        </form>
      </div>
    </div>
  );
}

async function UntukCoach({ cari }: { cari?: string }) {
  const [daftar, sisa] = await Promise.all([daftarPeluang(), sisaBelumDinilai()]);
  const [baru, dinilai, galat] = (cari ?? "").split(":");
  const dikejar = daftar.filter((d) => d.x.status === "dikejar");
  const lain = daftar.filter((d) => d.x.status !== "dikejar");
  return (
    <>
      <p className="hint" style={{ marginTop: 8, maxWidth: 720 }}>Peluang bisnis untuk Coach dari network: siapa yang bisa dijuali layanan Coach, diajak kolaborasi, atau membuka pintu. Dicari otomatis tiap malam.</p>
      {cari && <p className="hint" role="status" style={{ marginTop: 8 }}>{galat ? decodeURIComponent(galat) : `${dinilai} profil dinilai, ${baru} peluang baru.`}</p>}
      <div className="row" style={{ marginTop: 10 }}>
        <form action={cariPeluangSekarang}><button className="btn sm" disabled={!aiAktif() || sisa === 0}>Cari peluang sekarang</button></form>
        <span className="sub">{sisa ? `${sisa} profil belum dinilai. Sekali tekan menilai sampai 36 profil.` : "Semua profil sudah dinilai."}</span>
      </div>
      {dikejar.length > 0 && <><div className="sec">Sedang dikejar<span className="c">{dikejar.length}</span></div><div className="pgrid">{dikejar.map((d) => <KartuPeluang key={d.x.id} {...d} />)}</div></>}
      <div className="sec">Peluang baru<span className="c">{lain.length}</span></div>
      {lain.length === 0 && <p className="empty-note">Belum ada. Tekan Cari peluang sekarang, atau tunggu kerja malam.</p>}
      <div className="pgrid">{lain.map((d) => <KartuPeluang key={d.x.id} {...d} />)}</div>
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

function Tab({ tab }: { tab: string }) {
  return (
    <div className="seg2" role="tablist">
      <Link href="/simpul" scroll={false} className={tab === "coach" ? "on" : ""} role="tab" aria-selected={tab === "coach"}>Untuk Coach</Link>
      <Link href="/simpul?tab=network" scroll={false} className={tab === "network" ? "on" : ""} role="tab" aria-selected={tab === "network"}>Antar network</Link>
      <Link href="/simpul?tab=tim" scroll={false} className={tab === "tim" ? "on" : ""} role="tab" aria-selected={tab === "tim"}>Tim</Link>
      <Link href="/simpul?tab=pembeli" scroll={false} className={tab === "pembeli" ? "on" : ""} role="tab" aria-selected={tab === "pembeli"}>Pembeli</Link>
    </div>
  );
}

export default async function SimpulPage({ searchParams }: { searchParams: Promise<{ tab?: string; cari?: string }> }) {
  const sp = await searchParams;
  const tab = sp.tab === "network" || sp.tab === "tim" || sp.tab === "pembeli" ? sp.tab : "coach";
  if (tab === "coach") return <><h1>Simpul</h1><Tab tab={tab} /><UntukCoach cari={sp.cari} /></>;
  if (tab === "pembeli") return <><h1>Simpul</h1><Tab tab={tab} /><TabPembeli /></>;
  if (tab === "tim") return <><h1>Simpul</h1><Tab tab={tab} /><PowerTeam /></>;
  const [antrean, berjalan] = await Promise.all([
    daftarSimpul({ status: ["antrean"] }),
    daftarSimpul({ status: [...JALAN, "deal"] }),
  ]);
  return (
    <>
      <h1>Simpul</h1>
      <Tab tab={tab} />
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
