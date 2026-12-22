import { Fragment } from "react";
import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";
import { penyedia } from "@/lib/ai";
import { transkripAktif } from "@/lib/transkrip";
import { batasRiset, risetAktif, risetHarian } from "@/lib/riset";
import { bacaBobot, jalankanPencocokan, perbaruiBobot } from "@/lib/pencocokan";
import { FAKTOR, MIN_DEAL_UNTUK_BELAJAR } from "@/lib/cocok";
import { tgl } from "@/lib/format";
import { bacaTeksChapter } from "@/lib/bni";
import { daftarBni, rapikanDataImpor, simpanDaftarBni } from "@/lib/bni-server";
import { MAKS_PENGETAHUAN, bacaBrief, bacaPanduan, bacaPengetahuan } from "@/lib/peluang";
import { HARI, bacaHariBNI, buatBahanBNI } from "@/lib/bni-mingguan";
import { ambilTrackerLama, imporKeDb } from "@/lib/impor-jalan";
import { headers } from "next/headers";
import { alamatMcp, asalApp, daftarSambungan, putuskanSemua } from "@/lib/sambungan";
import { bacaHasilTes, bacaKonfigGcal, tesGcal } from "@/lib/gcal";

async function simpan(form: FormData) {
  "use server";
  await wajibCoach();
  const n = Math.max(0, Math.min(200, Number(form.get("riset")) || 0));
  await db.insert(s.settings).values({ kunci: "riset_per_hari", nilai: n }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: n, updatedAt: new Date() } });
  revalidatePath("/pengaturan");
}

async function simpanBni(form: FormData) {
  "use server";
  await wajibCoach();
  const chapter = bacaTeksChapter(String(form.get("chapter") ?? "").slice(0, 20000));
  const region = String(form.get("region") ?? "").split(/\r?\n|,/).map((x) => x.trim().slice(0, 60)).filter(Boolean);
  for (const r of Object.values(chapter)) if (r && !region.includes(r)) region.push(r);
  await simpanDaftarBni({ chapter, region });
  redirect("/pengaturan?bni=1");
}

async function simpanGcal(form: FormData) {
  "use server";
  await wajibCoach();
  const url = String(form.get("url") ?? "").trim();
  const token = String(form.get("token") ?? "").trim();
  if (!/^https:\/\/script\.google\.com\//.test(url) || !token) redirect("/pengaturan?gcal=salah");
  await db.insert(s.settings).values({ kunci: "gcal_skrip", nilai: { url, token } }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: { url, token }, updatedAt: new Date() } });
  const tes = await tesGcal({ url, token });
  await db.insert(s.settings).values({ kunci: "gcal_tes", nilai: tes }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: tes, updatedAt: new Date() } });
  const hasil = tes.ok ? "ok" : "gagal";
  redirect(`/pengaturan?gcal=${hasil}`);
}

async function imporLama(form: FormData) {
  "use server";
  await wajibCoach();
  const url = String(form.get("url") ?? "").trim();
  const token = String(form.get("token") ?? "").trim();
  if (!url || !token) redirect("/pengaturan?impor=kosong");
  let hasil = "";
  try {
    const h = await imporKeDb(db, await ambilTrackerLama(url, token));
    hasil = `ok:${h.profil}:${h.sesi}:${h.referral}:${h.jadwal}`;
  } catch (e) {
    hasil = "gagal:" + (e instanceof Error ? e.message : "tidak diketahui").slice(0, 150);
  }
  redirect(`/pengaturan?impor=${encodeURIComponent(hasil)}`);
}

async function simpanBrief(form: FormData) {
  "use server";
  await wajibCoach();
  const t = String(form.get("brief") ?? "").trim().slice(0, 20000);
  await db.insert(s.settings).values({ kunci: "brief_coach", nilai: t }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: t, updatedAt: new Date() } });
  // Brief berubah: semua profil dinilai ulang malam ini.
  if (form.get("ulang") === "1") await db.update(s.profiles).set({ peluangCekAt: null });
  redirect("/pengaturan?brief=1");
}

async function simpanTeks(kunci: "panduan_peluang" | "pengetahuan_bisnis", form: FormData) {
  "use server";
  await wajibCoach();
  const t = String(form.get("teks") ?? "").trim().slice(0, kunci === "pengetahuan_bisnis" ? MAKS_PENGETAHUAN : 20000);
  await db.insert(s.settings).values({ kunci, nilai: t }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: t, updatedAt: new Date() } });
  if (form.get("ulang") === "1") await db.update(s.profiles).set({ peluangCekAt: null });
  redirect(`/pengaturan?${kunci === "panduan_peluang" ? "panduan" : "ilmu"}=1`);
}

async function simpanHariBNI(form: FormData) {
  "use server";
  await wajibCoach();
  const n = Number(form.get("hari"));
  const nilai = Number.isInteger(n) && n >= 0 && n <= 6 ? n : null;
  if (nilai === null) await db.delete(s.settings).where(eq(s.settings.kunci, "hari_bni"));
  else await db.insert(s.settings).values({ kunci: "hari_bni", nilai }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai, updatedAt: new Date() } });
  if (form.get("sekarang") === "1") {
    const r = await buatBahanBNI();
    redirect(r.ok ? "/" : `/pengaturan?minggu=${encodeURIComponent(r.galat)}`);
  }
  redirect("/pengaturan?minggu=ok");
}

async function rapikanImpor() {
  "use server";
  await wajibCoach();
  const h = await rapikanDataImpor();
  revalidatePath("/", "layout");
  redirect(`/pengaturan?rapi=${h.profil}`);
}

async function cocokkan() {
  "use server";
  await wajibCoach();
  await perbaruiBobot();
  const r = await jalankanPencocokan();
  redirect(`/pengaturan?cocok=${r.baru}`);
}

async function riset() {
  "use server";
  await wajibCoach();
  const r = await risetHarian();
  redirect(`/pengaturan?riset=${r.jalan}`);
}

async function putuskanClaude() {
  "use server";
  await wajibCoach();
  await putuskanSemua();
  redirect("/pengaturan?claude=putus");
}

const LABEL_FAKTOR: Record<string, string> = { kecocokan: "Kecocokan", urgensi: "Urgensi", jalur_kenal: "Kuatnya jalur kenal", wilayah: "Wilayah", riwayat: "Hasil intro sebelumnya" };
const Status = ({ ok, ya, tidak }: { ok: boolean; ya: string; tidak: string }) => <p className="small"><span className={`tag ${ok ? "g" : "y"}`}>{ok ? "Aktif" : "Belum"}</span> {ok ? ya : tidak}</p>;

export default async function Pengaturan({ searchParams }: { searchParams: Promise<{ cocok?: string; riset?: string; bni?: string; minggu?: string; gcal?: string; impor?: string; rapi?: string; brief?: string; panduan?: string; ilmu?: string; claude?: string }> }) {
  const sp = await searchParams;
  const [[r], log, bobot, kuota, jobs] = await Promise.all([
    db.select().from(s.settings).where(eq(s.settings.kunci, "riset_per_hari")),
    db.select().from(s.questionLog).orderBy(desc(s.questionLog.createdAt)).limit(20),
    bacaBobot(),
    batasRiset(),
    db.select().from(s.researchJobs).orderBy(desc(s.researchJobs.createdAt)).limit(8),
  ]);
  const bni = await daftarBni();
  const gk = await bacaKonfigGcal();
  const [brief, panduan, ilmu, hariBNI] = await Promise.all([bacaBrief(), bacaPanduan(), bacaPengetahuan(), bacaHariBNI()]);
  const tesGk = gk ? await bacaHasilTes() : null;
  const ai = penyedia();
  const [sambungan, asal] = [await daftarSambungan(), asalApp(await headers())];
  const dipakai = sambungan.map((x) => x.dipakaiAt).filter((x) => x !== null).sort((a, b) => b.getTime() - a.getTime())[0];
  return (
    <div style={{ maxWidth: 640 }}>
      <h1>Pengaturan</h1>

      <div className="card" style={{ marginTop: 16, display: "grid", gap: 6 }}>
        <Status ok={Boolean(ai)} ya={`Asisten AI: ${ai?.nama} (${ai?.model})`} tidak="Asisten AI: pasang kunci DeepSeek" />
        <Status ok={transkripAktif()} ya="Rekam suara: transkripsi OpenAI" tidak="Rekam suara: pasang kunci OpenAI" />
        <Status ok={risetAktif()} ya="Riset internet: pencarian Tavily" tidak="Riset internet: pasang kunci Tavily dan AI" />
      </div>

      <form action={simpan} className="card" style={{ marginTop: 12 }}>
        <label className="l" htmlFor="riset" style={{ marginTop: 0 }}>Batas riset AI per hari</label>
        <input id="riset" name="riset" type="number" min={0} max={200} defaultValue={Number(r?.nilai ?? 10)} style={{ maxWidth: 140 }} />
        <p className="sub" style={{ marginTop: 6 }}>Riset luar paling banyak memakai token. Hari ini terpakai {kuota.terpakai} dari {kuota.batas}.</p>
        <button className="btn sm" style={{ marginTop: 12 }}>Simpan</button>
      </form>

      <form action={simpanBni} className="card" style={{ marginTop: 12 }}>
        <b>Chapter dan region BNI</b>
        {sp.bni && <p className="hint" role="status" style={{ marginTop: 8 }}>Daftar BNI tersimpan.</p>}
        <label className="l" htmlFor="bni-chapter">Chapter, satu per baris: Nama = Region</label>
        <textarea id="bni-chapter" name="chapter" rows={8} placeholder={"Grow = Jakarta Barat\nAmplify = Jakarta Barat\nMultiply = Bandung"}
          defaultValue={Object.entries(bni.chapter).sort().map(([c, r]) => (r ? `${c} = ${r}` : c)).join("\n")} />
        <label className="l" htmlFor="bni-region">Region, satu per baris</label>
        <textarea id="bni-region" name="region" rows={4} defaultValue={bni.region.join("\n")} />
        <p className="sub" style={{ marginTop: 6 }}>Chapter atau region baru yang diketik saat Catat 121 otomatis masuk ke sini.</p>
        <button className="btn sm" style={{ marginTop: 12 }}>Simpan</button>
      </form>

      <form action={simpanGcal} className="card" style={{ marginTop: 12 }}>
        <b>Google Calendar</b>
        <p className="sub" style={{ marginTop: 4 }}>Jadwal 121 otomatis dibuat, diubah, dan dihapus di Google Calendar Coach.</p>
        {sp.gcal === "salah" && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 8 }}>Alamat harus diawali https://script.google.com/ dan kata sandi diisi.</p>}
        <label className="l" htmlFor="gc-url">Alamat Web app</label>
        <input id="gc-url" name="url" type="text" defaultValue={gk?.url ?? ""} placeholder="https://script.google.com/macros/s/…/exec" autoComplete="off" />
        <label className="l" htmlFor="gc-token">Kata sandi (sama dengan di skrip)</label>
        <input id="gc-token" name="token" type="password" defaultValue={gk?.token ?? ""} autoComplete="off" />
        <button className="btn sm" style={{ marginTop: 12 }}>Simpan dan tes</button>
        {!gk && <p className="sub" style={{ marginTop: 8 }}>Belum tersambung.</p>}
        {gk && !tesGk && <p className="sub" style={{ marginTop: 8 }}>Tersimpan, tapi belum pernah dites. Tekan Simpan dan tes.</p>}
        {tesGk?.ok && <p className="hint" role="status" style={{ marginTop: 8 }}><b>Tersambung</b> ke kalender {tesGk.kalender ? `"${tesGk.kalender}"` : "Google"}. Jadwal baru otomatis masuk ke Calendar.</p>}
        {tesGk && !tesGk.ok && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 8 }}>Belum tersambung. {tesGk.alasan}</p>}

      </form>

      <form action={putuskanClaude} className="card" style={{ marginTop: 12 }}>
        <b>Claude</b>
        <p className="sub" style={{ marginTop: 4 }}>Input profil Network dan catatan 121 dari obrolan Claude. Claude bisa membaca dan menambah, serta mengubah profil, tapi tidak bisa menghapus.</p>
        {sp.claude === "putus" && <p className="hint" role="status" style={{ marginTop: 8 }}>Koneksi Claude diputuskan.</p>}
        {sambungan.length > 0 ? (
          <>
            <p className="hint" style={{ marginTop: 8 }}><b>Tersambung.</b> {dipakai ? `Terakhir dipakai ${tgl(dipakai)}.` : "Belum pernah dipakai."}</p>
            <button className="btn sm line" style={{ marginTop: 12 }}>Putuskan</button>
          </>
        ) : (
          <>
            <label className="l" htmlFor="claude-url">Di Claude: Customize, Connectors, Add custom connector, lalu tempel alamat ini</label>
            <input id="claude-url" type="text" readOnly value={alamatMcp(asal)} />
          </>
        )}
      </form>

      <form action={imporLama} className="card" style={{ marginTop: 12 }}>
        <b>Impor dari 121 tracker lama</b>
        <p className="sub" style={{ marginTop: 4 }}>Hanya membaca tracker lama, tidak mengubahnya. Aman diulang, data tidak dobel.</p>
        {sp.impor?.startsWith("ok:") && (() => { const [, a, b, c, d] = sp.impor.split(":"); return <p className="hint" role="status" style={{ marginTop: 8 }}><b>Selesai.</b> {a} orang, {b} sesi 121, {c} referral, {d} jadwal masuk.</p>; })()}
        {sp.impor?.startsWith("gagal:") && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 8 }}>Gagal. {sp.impor.slice(6)}</p>}
        {sp.impor === "kosong" && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 8 }}>Isi alamat dan token.</p>}
        <label className="l" htmlFor="im-url">Alamat Web app tracker lama</label>
        <input id="im-url" name="url" type="text" placeholder="https://script.google.com/macros/s/…/exec" autoComplete="off" />
        <label className="l" htmlFor="im-token">Token tracker lama</label>
        <input id="im-token" name="token" type="password" autoComplete="off" />
        <button className="btn sm" style={{ marginTop: 12 }}>Impor sekarang</button>
        <p className="sub" style={{ marginTop: 6 }}>Alamat dan token tidak disimpan.</p>
      </form>

      <form action={simpanHariBNI} className="card" style={{ marginTop: 12 }}>
        <b>Presentasi mingguan BNI</b>
        <p className="sub" style={{ marginTop: 4 }}>Sehari sebelum pertemuan chapter, Asisten menyiapkan bahan presentasi: gejala yang diajarkan ke chapter, permintaan rujukan yang spesifik, dan naskah sekitar 60 detik.</p>
        {sp.minggu && <p className="hint" role="status" style={{ marginTop: 8 }}>{sp.minggu === "ok" ? "Tersimpan." : decodeURIComponent(String(sp.minggu))}</p>}
        <label className="sub" htmlFor="hari" style={{ display: "block", marginTop: 8 }}>Hari pertemuan chapter Coach</label>
        <select id="hari" name="hari" defaultValue={hariBNI ?? ""}>
          <option value="">Belum diatur (bahan tidak dibuat otomatis)</option>
          {HARI.map((h, i) => <option key={h} value={i}>{h}</option>)}
        </select>
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn sm">Simpan</button>
          <button className="btn sm line" name="sekarang" value="1">Simpan dan buat bahan sekarang</button>
        </div>
      </form>

      <form action={simpanBrief} className="card" style={{ marginTop: 12 }}>
        <b>Bisnis Coach</b>
        <p className="sub" style={{ marginTop: 4 }}>Dasar AI mencari peluang untuk Coach: produk, harga, pembeli ideal, kolaborasi yang dicari. {brief.bawaan ? "Saat ini memakai ringkasan dari dokumen Mitologi Inspira, Lakon, company profile, dan kalender 2027." : "Memakai versi yang Coach simpan."}</p>
        {sp.brief && <p className="hint" role="status" style={{ marginTop: 8 }}>Tersimpan.</p>}
        <textarea name="brief" rows={14} defaultValue={brief.teks} aria-label="Brief bisnis Coach" style={{ marginTop: 8 }} />
        <label className="row small" style={{ marginTop: 8 }}><input type="checkbox" name="ulang" value="1" /> Nilai ulang semua profil dengan brief ini</label>
        <button className="btn sm" style={{ marginTop: 10 }}>Simpan</button>
      </form>

      <form action={simpanTeks.bind(null, "panduan_peluang")} className="card" style={{ marginTop: 12 }}>
        <b>Panduan membaca peluang</b>
        <p className="sub" style={{ marginTop: 4 }}>Cara AI menilai: tanda beli, pengambil keputusan, produk yang pas, skor. {panduan.bawaan ? "Versi 2, sudah disesuaikan dengan 8 buku sales. Silakan dikoreksi." : "Memakai versi yang Coach simpan. Kosongkan lalu simpan untuk kembali ke versi bawaan terbaru."} AI juga belajar dari pilihan Coach di kartu peluang (Tawarkan, Lewati, Deal, Loss) beserta alasannya.</p>
        {sp.panduan && <p className="hint" role="status" style={{ marginTop: 8 }}>Tersimpan.</p>}
        <textarea name="teks" rows={14} defaultValue={panduan.teks} aria-label="Panduan membaca peluang" style={{ marginTop: 8 }} />
        <label className="row small" style={{ marginTop: 8 }}><input type="checkbox" name="ulang" value="1" /> Nilai ulang semua profil</label>
        <button className="btn sm" style={{ marginTop: 10 }}>Simpan</button>
      </form>

      <form action={simpanTeks.bind(null, "pengetahuan_bisnis")} className="card" style={{ marginTop: 12 }}>
        <b>Pengetahuan bisnis</b>
        <p className="sub" style={{ marginTop: 4 }}>Tempel intisari buku atau materi bisnis di sini. Paling berguna kalau ditulis sebagai aturan (&ldquo;kalau seseorang menyebut X, mungkin dia butuh Y&rdquo;). Maksimal {MAKS_PENGETAHUAN.toLocaleString("id-ID")} huruf, saat ini {ilmu.teks.length.toLocaleString("id-ID")}. {ilmu.bawaan ? "Saat ini memakai intisari 8 buku sales dari Coach (bawaan). Kosongkan lalu simpan untuk kembali ke bawaan." : "Memakai versi yang Coach simpan. Kosongkan lalu simpan untuk kembali ke intisari 8 buku bawaan."}</p>
        {sp.ilmu && <p className="hint" role="status" style={{ marginTop: 8 }}>Tersimpan.</p>}
        <textarea name="teks" rows={10} defaultValue={ilmu.teks} maxLength={MAKS_PENGETAHUAN} aria-label="Pengetahuan bisnis" placeholder={"SPIN Selling\n- Kalau pembeli menyebut masalah tanpa dampak, tanyakan dampaknya dulu sebelum menawarkan.\n..."} style={{ marginTop: 8 }} />
        <label className="row small" style={{ marginTop: 8 }}><input type="checkbox" name="ulang" value="1" /> Nilai ulang semua profil</label>
        <button className="btn sm" style={{ marginTop: 10 }}>Simpan</button>
      </form>

      <div className="card" style={{ marginTop: 12 }}>
        <b>Data dan cadangan</b>
        {sp.rapi !== undefined && <p className="hint" role="status" style={{ marginTop: 8 }}>{sp.rapi} profil dirapikan.</p>}
        <p className="sub" style={{ marginTop: 4 }}>Rapikan hasil impor: semua ditandai member BNI, nama chapter dibuat seragam, region mengikuti chapter. Aman diulang.</p>
        <div className="row" style={{ marginTop: 10 }}>
          <form action={rapikanImpor}><button className="btn sm">Rapikan data impor</button></form>
          <a className="btn sm line" href="/api/ekspor" download>Unduh cadangan</a>
        </div>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <b>Pencocokan dan riset</b>
        <p className="sub" style={{ marginTop: 4 }}>Berjalan otomatis setiap malam. Bisa juga dijalankan sekarang.</p>
        {sp.cocok !== undefined && <p className="hint" role="status" style={{ marginTop: 8 }}>{sp.cocok === "0" ? "Tidak ada simpul baru." : `${sp.cocok} simpul baru masuk antrean.`}</p>}
        {sp.riset !== undefined && <p className="hint" role="status" style={{ marginTop: 8 }}>{sp.riset} riset dijalankan.</p>}
        <div className="row" style={{ marginTop: 10 }}>
          <form action={cocokkan}><button className="btn sm">Cocokkan sekarang</button></form>
          <form action={riset}><button className="btn sm line" disabled={!risetAktif()}>Riset sekarang</button></form>
        </div>
        <div className="lab" style={{ marginTop: 14 }}>Bobot skor</div>
        <dl className="kv">{FAKTOR.map((f) => <Fragment key={f}><dt>{LABEL_FAKTOR[f]}</dt><dd>{Math.round(bobot[f] * 100)}%</dd></Fragment>)}</dl>
        <p className="sub" style={{ marginTop: 6 }}>Bobot mulai bergeser setelah ada minimal {MIN_DEAL_UNTUK_BELAJAR} intro yang berhasil.</p>
        {jobs.length > 0 && (
          <>
            <div className="lab" style={{ marginTop: 14 }}>Riset terakhir</div>
            {jobs.map((j) => <p key={j.id} className="sub">{tgl(j.createdAt)} · {j.jenis} · {j.status}</p>)}
          </>
        )}
      </div>

      <div className="lab" style={{ marginTop: 20 }}>Log perubahan pertanyaan form</div>
      {log.length === 0 ? <p className="sub">Belum ada perubahan.</p> : log.map((l) => <p key={l.id} className="sub">{l.oleh}: {l.perubahan}</p>)}
    </div>
  );
}
