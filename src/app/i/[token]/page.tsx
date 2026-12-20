import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bacaLink, bankPertanyaan } from "@/lib/bank";
import { KOLOM_KONTAK, bankUntuk, type Jawaban } from "@/lib/form";
import { FormIsi } from "@/components/form-isi";
import { LinkTidakBerlaku, Publik } from "@/components/publik";

export const metadata: Metadata = { title: "Profil bisnis · Simpul", robots: { index: false } };

export default async function IsiSendiri({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await bacaLink(token, "isi");
  if (r.status !== "ok") return <LinkTidakBerlaku status={r.status} />;
  const l = r.link;
  const [p] = l.profileId ? await db.select().from(s.profiles).where(eq(s.profiles.id, l.profileId)) : [];
  const bank = bankUntuk(await bankPertanyaan(), { klien: p?.klien ?? false, kolom: l.kolom, ...(l.kolom.length && p ? { dataAda: Object.keys(p.data ?? {}) } : {}) });
  const kontak = l.kolom.length ? KOLOM_KONTAK.filter((k) => l.kolom.includes(k)) : [...KOLOM_KONTAK];
  const awal: Jawaban = p && !l.kolom.length ? { kontak: Object.fromEntries(KOLOM_KONTAK.map((k) => [k, p[k] ?? ""])) } : {};
  const sapa = p ? p.nama.trim().split(/\s+/)[0] : undefined;

  return (
    <Publik dari={sapa}>
      <h1>Profil bisnis</h1>
      <p className="hint" style={{ marginTop: 8 }}>
        {l.kolom.length ? `Paling banyak ${bank.length} pertanyaan singkat, hanya untuk bagian yang belum Coach catat.` : "Sekitar 3 menit. Pilihan berikutnya menyesuaikan jawaban Anda."}
      </p>
      <div className="fwrap" style={{ marginTop: 6 }}>
        <FormIsi token={token} bank={bank} kontak={kontak} awal={awal} />
      </div>
    </Publik>
  );
}
