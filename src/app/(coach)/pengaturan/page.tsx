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

async function simpan(form: FormData) {
  "use server";
  await wajibCoach();
  const n = Math.max(0, Math.min(200, Number(form.get("riset")) || 0));
  await db.insert(s.settings).values({ kunci: "riset_per_hari", nilai: n }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: n, updatedAt: new Date() } });
  revalidatePath("/pengaturan");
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

export default async function Pengaturan({ searchParams }: { searchParams: Promise<{ cocok?: string; riset?: string }> }) {
  const sp = await searchParams;
  const [[r], log, bobot, kuota, jobs] = await Promise.all([
    db.select().from(s.settings).where(eq(s.settings.kunci, "riset_per_hari")),
    db.select().from(s.questionLog).orderBy(desc(s.questionLog.createdAt)).limit(20),
    bacaBobot(),
    batasRiset(),
    db.select().from(s.researchJobs).orderBy(desc(s.researchJobs.createdAt)).limit(8),
  ]);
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
