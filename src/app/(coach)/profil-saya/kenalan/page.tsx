import type { Metadata } from "next";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { wajibCoach } from "@/lib/auth";
import { labelChapter } from "@/lib/bni";
import { waUrl } from "@/lib/format";
import { LABEL_ASAL, type Asal } from "@/lib/kartu-dasar";
import { pilahKenalan } from "@/lib/kartu-aksi";
import { Kirim } from "@/components/kirim";

export const metadata: Metadata = { title: "Kenalan baru · Simpul" };

const waktu = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
type Baris = typeof s.kenalan.$inferSelect;

function Orang({ k }: { k: Baris }) {
  const tujuan = k.profileId ? { href: `/network/${k.profileId}`, label: "Buka di Network" } : k.pembeliId ? { href: `/pembeli/${k.pembeliId}`, label: "Buka di pool pembeli" } : null;
  return (
    <li className="card" style={{ marginBottom: 8 }}>
      <b>{k.nama}</b>
      <div className="small">{[k.bisnis, k.chapter ? labelChapter(k.chapter) : LABEL_ASAL[k.asal as Asal], waktu.format(k.createdAt)].filter(Boolean).join(" · ")}{k.lama ? " · sudah pernah tercatat" : ""}{k.status === "abaikan" ? " · diabaikan" : ""}</div>
      <div className="row" style={{ marginTop: 10 }}>
        <a className="btn wa sm" href={waUrl(k.wa, "")} target="_blank" rel="noopener">WhatsApp</a>
        {tujuan && <Link prefetch={false} className="btn gray sm" href={tujuan.href}>{tujuan.label}</Link>}
        {k.status === "pilah" && ([["network", "Masukkan Network"], ["pembeli", "Jadi pembeli"], ["abaikan", "Abaikan"]] as const).map(([ke, label]) => (
          <form key={ke} action={pilahKenalan}><input type="hidden" name="id" value={k.id} /><input type="hidden" name="ke" value={ke} /><Kirim label={label} sibuk="Sebentar…" className="btn gray sm" /></form>
        ))}
      </div>
    </li>
  );
}

export default async function KenalanBaru() {
  await wajibCoach();
  const semua = await db.select().from(s.kenalan).orderBy(desc(s.kenalan.createdAt)).limit(100);
  const pilah = semua.filter((k) => k.status === "pilah"), lain = semua.filter((k) => k.status !== "pilah");
  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}><h1>Kenalan baru</h1><Link prefetch={false} className="btn gray sm" href="/profil-saya">Ubah kartu nama</Link></div>
      <p className="hint" style={{ marginTop: 6 }}>Orang yang mengisi kartu nama Anda, terbaru di atas. Paling banyak 100 nama.</p>
      {!semua.length && <div className="card">Belum ada. Nama akan muncul di sini setelah tamu mengisi kartu nama Anda.</div>}
      {pilah.length > 0 && <><h2 className="lab">Perlu dipilah <span className="c">{pilah.length}</span></h2><ul style={{ listStyle: "none", padding: 0, margin: 0 }}>{pilah.map((k) => <Orang key={k.id} k={k} />)}</ul></>}
      {lain.length > 0 && <><h2 className="lab">Sudah masuk <span className="c">{lain.length}</span></h2><ul style={{ listStyle: "none", padding: 0, margin: 0 }}>{lain.map((k) => <Orang key={k.id} k={k} />)}</ul></>}
    </>
  );
}
