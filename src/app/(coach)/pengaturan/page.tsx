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
import { daftarBni, simpanDaftarBni } from "@/lib/bni-server";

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

async function bagiKalender(form: FormData) {
  "use server";
  await wajibCoach();
  const baru = form.get("ganti") === "1" ? `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "") : null;
  const [ada] = await db.select().from(s.settings).where(eq(s.settings.kunci, "kalender_token"));
  const token = baru ?? (typeof ada?.nilai === "string" && ada.nilai.length >= 20 ? ada.nilai : `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, ""));
  await db.insert(s.settings).values({ kunci: "kalender_token", nilai: token }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: token, updatedAt: new Date() } });
  redirect("/pengaturan?kal=1");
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

const LABEL_FAKTOR: Record<string, string> = { kecocokan: "Kecocokan", urgensi: "Urgensi", jalur_kenal: "Kuatnya jalur kenal", wilayah: "Wilayah", riwayat: "Hasil intro sebelumnya" };
const Status = ({ ok, ya, tidak }: { ok: boolean; ya: string; tidak: string }) => <p className="small"><span className={`tag ${ok ? "g" : "y"}`}>{ok ? "Aktif" : "Belum"}</span> {ok ? ya : tidak}</p>;

export default async function Pengaturan({ searchParams }: { searchParams: Promise<{ cocok?: string; riset?: string; bni?: string; kal?: string }> }) {
  const sp = await searchParams;
  const [[r], log, bobot, kuota, jobs] = await Promise.all([
    db.select().from(s.settings).where(eq(s.settings.kunci, "riset_per_hari")),
    db.select().from(s.questionLog).orderBy(desc(s.questionLog.createdAt)).limit(20),
    bacaBobot(),
    batasRiset(),
    db.select().from(s.researchJobs).orderBy(desc(s.researchJobs.createdAt)).limit(8),
  ]);
  const bni = await daftarBni();
  const [kt] = await db.select().from(s.settings).where(eq(s.settings.kunci, "kalender_token"));
  const urlKal = typeof kt?.nilai === "string" ? `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/api/publik/kalender/${kt.nilai}` : null;
  const ai = penyedia();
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

      <div className="card" style={{ marginTop: 12 }}>
        <b>Google Calendar</b>
        <p className="sub" style={{ marginTop: 4 }}>Jadwal 121 muncul otomatis di Google Calendar Coach lewat langganan. Searah: dari Simpul ke Calendar.</p>
        {urlKal ? (
          <>
            <label className="l" htmlFor="kal-url">Alamat langganan (rahasia, jangan dibagikan)</label>
            <input id="kal-url" type="text" readOnly value={urlKal} />
            <p className="sub" style={{ marginTop: 6 }}>Di Google Calendar (web): Other calendars, tanda +, From URL, tempel alamat di atas. Google memperbarui langganan sekitar sekali sehari, jadi jadwal baru bisa terlambat. Untuk yang mendesak, pakai tombol "Tambah ke Google Calendar" di Jadwal.</p>
            <form action={bagiKalender} style={{ marginTop: 8 }}><input type="hidden" name="ganti" value="1" /><button className="btn sm line">Buat alamat baru (yang lama mati)</button></form>
          </>
        ) : (
          <form action={bagiKalender} style={{ marginTop: 10 }}><button className="btn sm">Buat alamat langganan</button></form>
        )}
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
