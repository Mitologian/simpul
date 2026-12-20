import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";

async function simpan(form: FormData) {
  "use server";
  await wajibCoach();
  const n = Math.max(0, Math.min(200, Number(form.get("riset")) || 0));
  await db.insert(s.settings).values({ kunci: "riset_per_hari", nilai: n }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai: n, updatedAt: new Date() } });
  revalidatePath("/pengaturan");
}

export default async function Pengaturan() {
  const [r] = await db.select().from(s.settings).where(eq(s.settings.kunci, "riset_per_hari"));
  const log = await db.select().from(s.questionLog).limit(20);
  return (
    <div style={{ maxWidth: 640 }}>
      <h1>Pengaturan</h1>
      <form action={simpan} className="card" style={{ marginTop: 16 }}>
        <label className="l" htmlFor="riset" style={{ marginTop: 0 }}>Batas riset AI per hari</label>
        <input id="riset" name="riset" type="number" min={0} max={200} defaultValue={Number(r?.nilai ?? 25)} style={{ maxWidth: 140 }} />
        <p className="sub" style={{ marginTop: 6 }}>Riset luar paling banyak memakai token. Angka ini membatasi jumlah riset per hari.</p>
        <button className="btn sm" style={{ marginTop: 12 }}>Simpan</button>
      </form>
      <div className="lab" style={{ marginTop: 20 }}>Log perubahan pertanyaan form</div>
      {log.length === 0 ? <p className="sub">Belum ada perubahan.</p> : log.map((l) => <p key={l.id} className="sub">{l.oleh}: {l.perubahan}</p>)}
    </div>
  );
}
