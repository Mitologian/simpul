import Link from "next/link";
import { asc, eq, or, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { per121Mingguan, jadwalMendatang, referralList, catatanTerakhir, lamaTidakDisapa, langkahTerbuka, jadwalBelumDicatat } from "@/lib/data";
import { janjiTerbuka } from "@/lib/bekal";
import { selesaiJanji } from "@/lib/aksi-janji";
import { selesaiLangkah } from "@/lib/aksi-sesi";
import { intiSesi, SUMBER_UPDATE } from "@/lib/sesi-dasar";
import { tambahJadwal, batalkanJadwal } from "@/lib/aksi";
import { ubahTingkat, sudahTerimaKasih } from "@/lib/aksi-rujukan";
import { TINGKAT_RUJUKAN, champion, geserHari } from "@/lib/rujukan";
import { Ring } from "@/components/ikon";
import { gcalUrl } from "@/lib/kalender";
import { inisial, depan, tgl, jadwal as fmtJadwal, rp, waUrl, DALAM, hariIni } from "@/lib/format";

const TAB = [["lanjut", "Tindak lanjut"], ["jadwal", "Jadwal"], ["referral", "Referral"], ["catatan", "Catatan"]] as const;

function statistik(w: number[]) {
  const sel = w.slice(0, -1); // minggu berjalan belum selesai
  const rata = sel.length ? sel.reduce((a, b) => a + b, 0) / sel.length : 0;
  const kena = sel.length ? Math.round((sel.filter((x) => x >= 4).length / sel.length) * 100) : 0;
  let best = 0, cur = 0;
  for (const x of sel) { cur = x >= 4 ? cur + 1 : 0; best = Math.max(best, cur); }
  let streak = 0;
  for (let i = sel.length - 1; i >= 0 && sel[i] >= 4; i--) streak++;
  return { rata, kena, best, streak };
}

/** Data tab yang dibuka, diambil bersamaan dengan angka di atasnya. */
async function dataTab(tab: string, p?: string): Promise<{
  kenal?: { id: string; nama: string }[]; refs?: Awaited<ReturnType<typeof referralList>>; catatan?: Awaited<ReturnType<typeof catatanTerakhir>>;
  lanjut?: [Awaited<ReturnType<typeof lamaTidakDisapa>>, Awaited<ReturnType<typeof langkahTerbuka>>, Awaited<ReturnType<typeof jadwalBelumDicatat>>, Awaited<ReturnType<typeof janjiTerbuka>>];
}> {
  if (tab === "jadwal") return { kenal: await db.select({ id: s.profiles.id, nama: s.profiles.nama }).from(s.profiles).where(p ? or(eq(s.profiles.kenalCoach, true), sql`${s.profiles.id}::text = ${p}`) : eq(s.profiles.kenalCoach, true)).orderBy(asc(s.profiles.nama)) };
  if (tab === "referral") return { refs: await referralList() };
  if (tab === "catatan") return { catatan: await catatanTerakhir() };
  return { lanjut: await Promise.all([lamaTidakDisapa(20), langkahTerbuka(), jadwalBelumDicatat(), janjiTerbuka()]) };
}

export default async function Halaman121({ searchParams }: { searchParams: Promise<{ tab?: string; p?: string }> }) {
  const { tab = "lanjut", p } = await searchParams;
  const [w, jadwal, isiData] = await Promise.all([per121Mingguan(26), jadwalMendatang(20), dataTab(tab, p)]);
  const n = w[25];
  const w8 = w.slice(-8);
  const st = statistik(w);

  let isi: React.ReactNode = null;
  if (tab === "jadwal") {
    const kenal = isiData.kenal ?? [];
    isi = (
      <div className="grid2" style={{ marginTop: 10, alignItems: "start" }}>
        <div>
          {jadwal.length === 0 && <p className="empty-note">Belum ada jadwal.</p>}
          {jadwal.map(({ j, p }) => (
            <div className="card" key={j.id} style={{ marginBottom: 10 }}>
              <div className="row" style={{ flexWrap: "nowrap" }}>
                <div className="av g">{inisial(p.nama)}</div>
                <div className="sp"><b>{p.nama}</b><div className="sub">{fmtJadwal(j.mulai)}{j.tempat ? ` · ${j.tempat}` : ""}</div></div>
                {j.gcalEventId && <span className="tag g">Calendar</span>}
              </div>
              {j.agenda && <p className="sub" style={{ marginTop: 8 }}>Agenda: {j.agenda}</p>}
              <div className="row" style={{ marginTop: 10 }}>
                {!j.gcalEventId && <a className="btn sm line" target="_blank" rel="noopener" href={gcalUrl({ id: j.id, nama: p.nama, mulai: j.mulai, tempat: j.tempat, agenda: j.agenda })}>Tambah ke Google Calendar</a>}
                <form action={batalkanJadwal.bind(null, j.id)}><button className="btn sm gray">Batalkan</button></form>
              </div>
              {p.wa && <div className="row" style={{ marginTop: 10 }}><a className="btn sm wa" target="_blank" rel="noopener" href={waUrl(p.wa, `Halo ${depan(p.nama)}, mengingatkan 121 kita ${fmtJadwal(j.mulai)}${j.tempat ? " di " + j.tempat : ""}. Sampai ketemu!`)}>Ingatkan</a></div>}
            </div>
          ))}
        </div>
        <form className="card" action={tambahJadwal}>
          <h2>Jadwalkan 121</h2>
          <label className="l" htmlFor="jw">Dengan</label>
          <select id="jw" name="profileId" defaultValue={p} required>{kenal.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select>
          <div className="row" style={{ flexWrap: "nowrap" }}>
            <div className="sp"><label className="l" htmlFor="jd">Tanggal</label><input type="date" id="jd" name="tanggal" defaultValue={hariIni()} required /></div>
            <div className="sp"><label className="l" htmlFor="jt">Jam</label><input type="time" id="jt" name="jam" defaultValue="10:00" /></div>
          </div>
          <label className="l" htmlFor="jp">Tempat</label><input type="text" id="jp" name="tempat" placeholder="Zoom, kafe, kantor…" />
          <label className="l" htmlFor="ja">Agenda</label><input type="text" id="ja" name="agenda" />
          <p className="sub" style={{ marginTop: 10 }}>Masuk otomatis ke Google Calendar kalau sudah disambungkan di <Link prefetch={false} href="/pengaturan">Pengaturan</Link>. Kalau belum, pakai tombol &quot;Tambah ke Google Calendar&quot; di jadwalnya.</p>
          <button className="btn full" style={{ marginTop: 14 }}>Simpan jadwal</button>
        </form>
      </div>
    );
  } else if (tab === "referral") {
    const refs = isiData.refs ?? [];
    const nilai = refs.filter((x) => x.r.status === "jadi").reduce((a, x) => a + (x.r.nilai ?? 0), 0);
    // Tombol tingkat dan terima kasih hanya untuk rujukan 30 hari terakhir, bukan data impor lama.
    const baru = geserHari(hariIni(), -30);
    const champ = champion(refs.filter((x) => x.r.arah === "masuk").map(({ r, p }) => ({ profileId: p.id, nama: p.nama, bisnis: p.bisnis, tingkat: r.tingkat, status: r.status, tanggal: r.tanggal })), 3);
    isi = (
      <>
        <div className="kp3" style={{ marginTop: 10 }}>
          <div><b>{refs.filter((x) => x.r.arah === "masuk").length}</b><span>referral diterima</span></div>
          <div><b>{refs.filter((x) => x.r.arah === "keluar").length}</b><span>referral diberikan</span></div>
          <div><b>{rp(nilai)}</b><span>nilai jadi</span></div>
        </div>
        <p className="hint" style={{ marginTop: 12 }}>Referral pribadi dan Givers Gain, gratis. Intro berbayar ada di menu Simpul.</p>
        {champ.length > 0 && <>
          <div className="lab" style={{ marginTop: 14 }}>Champion: paling sering dan paling hangat merujuk</div>
          {champ.map((c) => (
            <Link prefetch={false} className="li" key={c.profileId} href={`/network/${c.profileId}`} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="av gr">{inisial(c.nama)}</div>
              <div className="sp"><b>{c.nama}</b><span className="s">{c.bisnis} · {c.jumlah} rujukan{c.jadi ? `, ${c.jadi} jadi` : ""}</span></div>
            </Link>
          ))}
          <p className="sub" style={{ marginTop: 6 }}>Rawat mereka: minta pendapat, kenalkan ke mitra Coach, undang ke acara khusus, dan beri rujukan balik.</p>
        </>}
        <div className="lab" style={{ marginTop: 14 }}>Semua referral</div>
        {refs.map(({ r, p }) => (
          <div className="li" key={r.id} style={{ cursor: "default", flexWrap: "wrap" }}>
            <div className={`av ${r.arah === "masuk" ? "gr" : ""}`}>{r.arah === "masuk" ? "⬇" : "⬆"}</div>
            <div className="sp"><b>{r.deskripsi}</b><span className="s">{tgl(r.tanggal)} · {r.arah === "masuk" ? "dapat dari" : "beri ke"} {p.nama}{r.tingkat ? ` · tingkat ${r.tingkat}: ${TINGKAT_RUJUKAN[r.tingkat - 1].toLowerCase()}` : ""}</span></div>
            <span className={`tag ${r.status === "jadi" ? "g" : "y"}`}>{r.status}{r.nilai ? ` · ${rp(r.nilai)}` : ""}</span>
            {r.arah === "masuk" && r.tanggal >= baru && (!r.tingkat || !r.terimaKasihAt) && (
              <div className="row" style={{ flexBasis: "100%", marginTop: 6 }}>
                {!r.tingkat && (
                  <form action={ubahTingkat.bind(null, r.id)} className="row">
                    <select name="tingkat" aria-label="Tingkat rujukan" defaultValue="">
                      <option value="" disabled>Tingkat rujukan</option>
                      {TINGKAT_RUJUKAN.map((t, i) => <option key={t} value={i + 1}>{i + 1}. {t}</option>)}
                    </select>
                    <button className="btn sm line">Simpan</button>
                  </form>
                )}
                {!r.terimaKasihAt && <form action={sudahTerimaKasih.bind(null, r.id)}><button className="btn sm gray">Sudah terima kasih dan kabari hasil</button></form>}
              </div>
            )}
          </div>
        ))}
      </>
    );
  } else if (tab === "catatan") {
    const c = isiData.catatan ?? [];
    isi = (
      <div style={{ marginTop: 10 }}>
        {c.length === 0 && <p className="empty-note">Belum ada catatan 121.</p>}
        {c.map(({ c, p }) => (
          <Link prefetch={false} className="li" key={c.id} href={`/network/${p.id}#riwayat`} style={{ textDecoration: "none", color: "inherit" }}>
            <div className="av">{inisial(p.nama)}</div>
            <div className="sp"><b>{p.nama}</b><span className="s">{c.sumber === SUMBER_UPDATE ? "Di luar 121" : "121"} · {intiSesi(c.catatan) || c.nextStep || p.bisnis}</span></div>
            <span className="s">{tgl(c.tanggal)}</span>
          </Link>
        ))}
      </div>
    );
  } else {
    const [lamaSemua, nx, belum, janji] = isiData.lanjut!;
    const ada = new Set([...nx, ...belum].map((x) => x.p.id));
    const lama = lamaSemua.filter(({ p }) => !ada.has(p.id)).slice(0, 6);
    const aksi = (id: string, utama = true) => (
      <>
        <Link prefetch={false} className={`btn sm${utama ? "" : " line"}`} href={`/network/${id}/sesi?jenis=luar`}>Catat perkembangan</Link>
        <Link prefetch={false} className="btn sm line" scroll={false} href={`/121?tab=jadwal&p=${id}`}>Jadwalkan 121</Link>
        <Link prefetch={false} className="btn sm line" href={`/network/${id}#riwayat`}>Riwayat</Link>
        <Link prefetch={false} className="btn sm line" href={`/network/${id}/ubah`}>Ubah data</Link>
      </>
    );
    const kepala = (p: { nama: string }, s2: string) => <div className="row" style={{ flexWrap: "nowrap" }}><div className="av">{inisial(p.nama)}</div><div className="sp"><b>{p.nama}</b><div className="sub">{s2}</div></div></div>;
    isi = (
      <>
        {belum.length > 0 && <>
          <div className="sec">121 belum dicatat<span className="c">{belum.length}</span></div>
          <div className="pgrid">{belum.map(({ j, p }) => (
            <div className="card" key={j.id}>
              {kepala(p, `${p.bisnis} · dijadwalkan ${fmtJadwal(j.mulai)}`)}
              <div className="row" style={{ marginTop: 10, gap: 6 }}>
                <Link prefetch={false} className="btn sm" href={`/network/${p.id}/sesi`}>Catat 121 ini</Link>
                <form action={batalkanJadwal.bind(null, j.id)}><button className="btn sm gray">Tidak jadi ketemu</button></form>
              </div>
            </div>
          ))}</div>
        </>}
        {janji.length > 0 && <>
          <div className="sec">Janji dan pengingat Coach<span className="c">{janji.length}</span></div>
          {janji.map(({ x, p }) => (
            <form key={x.id} action={selesaiJanji.bind(null, x.id)} className="li">
              <div className="sp"><b>{x.teks}</b><span className="s">{p.nama} · paling lambat {tgl(x.batas)}{x.batas < hariIni() ? " · lewat" : ""}</span></div>
              <button className="btn sm line">Sudah</button>
            </form>
          ))}
        </>}
        {nx.length > 0 && <>
          <div className="sec">Langkah berikutnya<span className="c">{nx.length}</span></div>
          <div className="pgrid">{nx.map(({ c, p }) => (
            <div className="card" key={c.id}>
              {kepala(p, `${p.bisnis} · ${tgl(c.tanggal)}`)}
              <div className="row" style={{ background: "var(--red2)", color: "var(--redt)", borderRadius: 10, padding: "6px 10px", fontSize: 13, marginTop: 10, flexWrap: "nowrap" }}>
                <span className="sp">{c.nextStep}</span>
                <form action={selesaiLangkah.bind(null, c.id)}><button className="btn sm line">Sudah</button></form>
              </div>
              <div className="row" style={{ marginTop: 10, gap: 6 }}>{aksi(p.id)}</div>
            </div>
          ))}</div>
        </>}
        {lama.length > 0 && <>
          <div className="sec">Sudah lama tidak ngobrol<span className="c">{lama.length}</span></div>
          <div className="pgrid">{lama.map(({ p, last }) => (
            <div className="card" key={p.id}>
              {kepala(p, `${p.bisnis} · ${last ? `terakhir ${tgl(last)}` : "belum pernah 121"}`)}
              <div className="row" style={{ marginTop: 10, gap: 6 }}>
                {p.wa && <a className="btn sm wa" target="_blank" rel="noopener" href={waUrl(p.wa, `Halo ${depan(p.nama)}, apa kabar? Kapan bisa ${last ? "121 lagi" : "121"}?`)}>WhatsApp</a>}
                {aksi(p.id, false)}
              </div>
            </div>
          ))}</div>
        </>}
        {nx.length + lama.length + belum.length + janji.length === 0 && <p className="empty-note">Belum ada yang perlu ditindaklanjuti.</p>}
      </>
    );
  }

  return (
    <>
      <div className="row"><h1 className="sp">121</h1><Link prefetch={false} className="btn" href="/catat">● Catat 121</Link></div>
      <div className="grid2" style={{ marginTop: 16, alignItems: "stretch" }}>
        <div className="hero" style={{ flexDirection: "column", alignItems: "stretch" }}>
          <div className="row" style={{ flexWrap: "nowrap", gap: 14 }}>
            <Ring n={n} />
            <div><small>MINGGU INI</small><b>{n >= 4 ? "Target tercapai" : `${4 - n} lagi untuk target`}</b><div className="sm2">{jadwal.length} terjadwal · streak {st.streak} minggu</div></div>
          </div>
          <div className="bars">
            <div className="tline" style={{ bottom: (4 / 5) * 66 + 18 }} />
            {w8.map((c, i) => (
              <div key={i} className={`${c >= 4 ? "hit" : ""} ${i === 7 ? "cur" : ""}`}><span>{c || ""}</span><i style={{ height: (Math.max(Math.min(c, 5), 0.2) / 5) * 66 }} /></div>
            ))}
          </div>
          <div className="sm2">8 minggu terakhir · garis putus = target 4</div>
        </div>
        <div className="card">
          <h2>Konsistensi 26 minggu</h2>
          <div className="strip">{w.map((c, i) => <i key={i} className={c >= 4 ? "h" : c >= 1 ? "p" : ""} />)}</div>
          <div className="kp3">
            <div><b>{st.rata.toFixed(1).replace(".", ",")}</b><span>rata-rata per minggu</span></div>
            <div><b>{st.kena}%</b><span>minggu kena target</span></div>
            <div><b>{st.best}</b><span>streak terpanjang</span></div>
          </div>
        </div>
      </div>
      <nav className="seg2" aria-label="Bagian 121">
        {TAB.map(([k, l]) => <Link prefetch={false} key={k} scroll={false} href={`/121?tab=${k}`} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined}>{l}</Link>)}
      </nav>
      {isi}
    </>
  );
}
