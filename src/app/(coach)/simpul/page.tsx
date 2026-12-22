import Link from "next/link";
import { daftarSimpul, JALAN } from "@/lib/data";
import { setujuiSimpul } from "@/lib/aksi";
import { Pasangan, TombolLewati, JALUR, LABEL_STATUS } from "@/components/kartu";
import { depan, rp, waUrl } from "@/lib/format";
import { daftarPeluang, sisaBelumDinilai } from "@/lib/peluang";
import { JENIS_PELUANG, type JenisPeluang } from "@/lib/peluang-dasar";
import { ALASAN_TIDAK_COCOK, ALASAN_TIDAK_JADI, LABEL_PELUANG, PELUANG_AKTIF, STATUS_PELUANG, tahapPeluang, tombolBerhasil } from "@/lib/tahap-peluang";
import { cariPeluangSekarang, ubahStatusPeluang } from "@/lib/aksi-peluang";
import { aiAktif } from "@/lib/ai";
import { isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { susunPowerTeam } from "@/lib/power-team";
import { TabPembeli } from "./tab-pembeli";

const TAHAP = ["japri", "grup", "bertemu", "proposal", "deal"];

/** Alasan sebagai tombol: sekali tekan langsung tersimpan. */
function TutupPeluang({ id, status, label, tanya, alasan }: { id: string; status: "dilewati" | "gagal"; label: string; tanya: string; alasan: string[] }) {
  return (
    <details className="lw">
      <summary className="btn sm gray">{label}</summary>
      <form action={ubahStatusPeluang.bind(null, id, status)} className="lwf">
        <span className="sub" style={{ flexBasis: "100%" }}>{tanya} Pilih satu, kartu ini langsung ditutup dan AI belajar dari alasannya.</span>
        {alasan.map((a) => <button key={a} name="alasan" value={a}>{a}</button>)}
      </form>
    </details>
  );
}

function KartuPeluang({ x, p }: Awaited<ReturnType<typeof daftarPeluang>>[number]) {
  const t = tahapPeluang(x);
  const ke = (status: string, label: string, utama = false) => <form action={ubahStatusPeluang.bind(null, x.id, status)}><button className={`btn sm${utama ? "" : " line"}`}>{label}</button></form>;
  return (
    <div className="card">
      <Link href={`/network/${p.id}`} prefetch={false} style={{ color: "inherit" }}><b style={{ fontSize: 15 }}>{p.nama}</b></Link>
      <span className="sub"> · {p.bisnis}</span>
      <div style={{ marginTop: 4 }}><b>{x.produk}</b></div>
      <p className="sub" style={{ marginTop: 3 }}>{x.alasan}</p>
      {x.langkah && ["baru", "dikejar"].includes(t) && <p style={{ marginTop: 6, fontSize: 14 }}>Saran langkah: {x.langkah}</p>}
      <div className="row" style={{ marginTop: 7, gap: 5 }}>
        <span className="tag">skor {x.skor}</span><span className="tag n">{JENIS_PELUANG[x.jenis as JenisPeluang] ?? x.jenis}</span>
        {!PELUANG_AKTIF.includes(t) && <span className={`tag ${t === "berhasil" ? "g" : "y"}`}>{LABEL_PELUANG[t]}{x.catatan ? `: ${x.catatan}` : ""}</span>}
      </div>
      <div className="row" style={{ marginTop: 12, gap: 6 }}>
        {t === "baru" && <>{ke("dikejar", "Mau saya dekati", true)}{ke("ditawarkan", "Sudah saya tawarkan")}<TutupPeluang id={x.id} status="dilewati" label="Tidak cocok" tanya="Kenapa tidak cocok?" alasan={ALASAN_TIDAK_COCOK} /></>}
        {t === "dikejar" && <>{ke("ditawarkan", "Sudah saya tawarkan", true)}<TutupPeluang id={x.id} status="dilewati" label="Tidak cocok" tanya="Kenapa tidak cocok?" alasan={ALASAN_TIDAK_COCOK} /></>}
        {t === "ditawarkan" && <>{ke("berhasil", tombolBerhasil(x.jenis), true)}<TutupPeluang id={x.id} status="gagal" label="Tidak jadi" tanya="Kenapa tidak jadi?" alasan={ALASAN_TIDAK_JADI} /></>}
        {!PELUANG_AKTIF.includes(t) && ke("baru", "Buka lagi")}
      </div>
      {["dikejar", "ditawarkan"].includes(t) && (
        <div className="row" style={{ marginTop: 8, gap: 6 }}>
          {p.wa && <a className="btn sm wa" target="_blank" rel="noopener" href={waUrl(p.wa, `Halo ${depan(p.nama)}, `)}>WhatsApp</a>}
          <Link className="btn sm line" prefetch={false} href={`/network/${p.id}/sesi?jenis=luar`}>Catat obrolan</Link>
        </div>
      )}
    </div>
  );
}

async function UntukCoach({ cari }: { cari?: string }) {
  const [semua, sisa] = await Promise.all([daftarPeluang([...STATUS_PELUANG]), sisaBelumDinilai()]);
  const [baru, dinilai, galat] = (cari ?? "").split(":");
  const di = (...t: string[]) => semua.filter((d) => t.includes(tahapPeluang(d.x)));
  const bagian: [string, string, typeof semua][] = [
    ["Menunggu jawaban dia", "Sudah Coach tawarkan. Tandai kalau sudah ada hasilnya.", di("ditawarkan")],
    ["Sedang didekati", "Hubungi atau ajak 121. Setelah menawarkan, tekan Sudah saya tawarkan.", di("dikejar")],
  ];
  const lain = di("baru"), tutup = di("berhasil", "gagal", "dilewati").sort((a, b) => b.x.updatedAt.getTime() - a.x.updatedAt.getTime()).slice(0, 30);
  return (
    <>
      <p className="hint" style={{ marginTop: 8, maxWidth: 720 }}>Siapa di network yang bisa jadi klien Coach, diajak kerja sama, atau membukakan pintu. Dicari otomatis tiap malam.</p>
      <p className="sub" style={{ marginTop: 6, maxWidth: 720 }}>Alurnya: Usulan baru → Sedang didekati → Menunggu jawaban dia → Berhasil atau Tidak jadi.</p>
      {cari && <p className="hint" role="status" style={{ marginTop: 8 }}>{galat ? decodeURIComponent(galat) : `${dinilai} profil dinilai, ${baru} peluang baru.`}</p>}
      <div className="row" style={{ marginTop: 10 }}>
        <form action={cariPeluangSekarang}><button className="btn sm" disabled={!aiAktif() || sisa === 0}>Cari peluang sekarang</button></form>
        <span className="sub">{sisa ? `${sisa} profil belum dinilai. Sekali tekan menilai sampai 36 profil.` : "Semua profil sudah dinilai."}</span>
      </div>
      {bagian.filter(([, , d]) => d.length).map(([judul, ket, d]) => (
        <section key={judul}>
          <div className="sec">{judul}<span className="c">{d.length}</span></div>
          <p className="sub" style={{ margin: "2px 0 8px" }}>{ket}</p>
          <div className="pgrid">{d.map((y) => <KartuPeluang key={y.x.id} {...y} />)}</div>
        </section>
      ))}
      <div className="sec">Usulan baru<span className="c">{lain.length}</span></div>
      {lain.length === 0 && <p className="empty-note">Belum ada. Tekan Cari peluang sekarang, atau tunggu kerja malam.</p>}
      <div className="pgrid">{lain.map((d) => <KartuPeluang key={d.x.id} {...d} />)}</div>
      {tutup.length > 0 && (
        <details style={{ marginTop: 20 }}>
          <summary className="btn sm line" style={{ display: "inline-flex" }}>Lihat yang sudah selesai ({tutup.length})</summary>
          <div className="pgrid" style={{ marginTop: 10 }}>{tutup.map((d) => <KartuPeluang key={d.x.id} {...d} />)}</div>
        </details>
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
      <p className="hint" style={{ marginTop: 8, maxWidth: 720 }}>Dua orang di network yang bisa saling dikenalkan: satu butuh, satu punya. Coach yang memutuskan.</p>
      <p className="sub" style={{ marginTop: 6, maxWidth: 720 }}>Alurnya: Coach setuju → pesan berisi link kartu ke yang butuh dulu, dia geser kanan kalau mau atau kiri kalau tidak → kalau mau, link yang sama ke pihak satunya → dua-duanya mau, buat grup bertiga.</p>
      <div className="sec">Usulan pasangan<span className="c">{antrean.length}</span></div>
      {antrean.length === 0 && <p className="empty-note">Belum ada pasangan baru. Pencocokan berjalan tiap malam.</p>}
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
              <form action={setujuiSimpul.bind(null, m.id)}><button className="btn sm">Setuju, siapkan pesan</button></form>
              <TombolLewati id={m.id} />
              <Link className="btn sm line" href={`/simpul/${m.id}`}>Detail</Link>
            </div>
          </div>
        ))}
      </div>
      <div className="sec">Sedang dikenalkan<span className="c">{berjalan.length}</span></div>
      <div className="pgrid">
        {berjalan.map(({ m, a, b }) => {
          const k = TAHAP.indexOf(m.status);
          return (
            <Link className="card" key={m.id} href={`/simpul/${m.id}`} style={{ textDecoration: "none", color: "inherit" }}>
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
    </>
  );
}
