import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { kolomKosong, KOLOM_INTI } from "@/lib/data";
import { linkIsiSendiri } from "@/lib/aksi";
import { Ikon } from "@/components/ikon";
import { DALAM, depan, waUrl } from "@/lib/format";
import { redirect } from "next/navigation";
import { CatatSaya } from "@/components/catat-saya";
import { KOLOM_PROFIL_CATAT } from "@/lib/catat";
import { aiAktif } from "@/lib/ai";
import { transkripAktif } from "@/lib/transkrip";

const CARA = [
  ["saya", "mic", "", "Saya yang isi", "Rekam brief atau obrolan. AI mengisi kolom."],
  ["dia", "send", "g", "Minta dia yang isi", "Kirim link lewat WhatsApp. Dia hanya melihat kolom yang kosong."],
  ["dua", "simpul", "k", "Keduanya", "Coach rekam sekarang, sisanya dia isi lewat link."],
] as const;

async function buatLinkIsi(form: FormData) {
  "use server";
  const pid = String(form.get("p"));
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, pid));
  if (!p) return;
  const kolom = KOLOM_INTI.filter(([k]) => !p[k]).map(([k]) => k as string);
  const token = await linkIsiSendiri(pid, kolom);
  redirect(`/catat?p=${pid}&cara=dia&t=${token}`);
}

export default async function Catat({ searchParams }: { searchParams: Promise<{ p?: string; cara?: string; t?: string; simpan?: string }> }) {
  const sp = await searchParams;
  const kenal = await db.select().from(s.profiles).where(eq(s.profiles.kenalCoach, true)).orderBy(asc(s.profiles.nama));
  const p = kenal.find((x) => x.id === sp.p) ?? null;
  const cara = sp.cara ?? "saya";
  const kosong = p ? kolomKosong(p) : [];
  const url = sp.t ? `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/i/${sp.t}` : null;

  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <div className="row"><h1 className="sp">Catat 121</h1><Link className="ib" href="/" aria-label="Tutup">✕</Link></div>
      <form action="/catat" className="row" style={{ marginTop: 12, flexWrap: "nowrap" }}>
        <label className="l" htmlFor="p" style={{ margin: 0 }}>Dengan</label>
        <select id="p" name="p" defaultValue={p?.id ?? ""} required>
          <option value="" disabled>Pilih orang…</option>
          {kenal.map((x) => <option key={x.id} value={x.id}>{x.nama} · {x.bisnis}</option>)}
        </select>
        <input type="hidden" name="cara" value={cara} />
        <button className="btn sm line">Pilih</button>
      </form>
      {p && (
        <>
          <div className="card" style={{ marginTop: 10, display: "flex", gap: 12, alignItems: "center" }}>
            <div className="av">{depan(p.nama)[0]}</div>
            <div className="sp"><b>{p.nama}</b><div className="sub">{p.bisnis} · {DALAM[p.kedalaman]}</div></div>
            <span className="tag y">{KOLOM_INTI.length - kosong.length}/{KOLOM_INTI.length} terisi</span>
          </div>
          {kosong.length > 0 && <div className="gapb"><b>Masih kosong:</b> {kosong.join(" · ")}</div>}
          <label className="l">Siapa yang mengisi?</label>
          {CARA.map(([k, ic, cl, t, s2]) => (
            <Link key={k} href={`/catat?p=${p.id}&cara=${k}`} className={`way${cara === k ? " on" : ""}`} aria-current={cara === k ? "true" : undefined} style={{ textDecoration: "none" }}>
              <span className={`wi ${cl}`}><Ikon n={ic} /></span>
              <span><b>{k === "dia" ? `Minta ${depan(p.nama)} yang isi` : t}</b><br /><span className="sub">{s2}</span></span>
            </Link>
          ))}
          {cara === "dia" ? (
            url ? (
              <>
                {sp.simpan && <p className="hint" role="status" style={{ marginTop: 16 }}>Catatan 121 tersimpan. Sisanya kirim ke {depan(p.nama)} lewat link ini.</p>}
                <div className="wa" style={{ marginTop: 16 }}>{`Halo ${depan(p.nama)}, mohon lengkapi beberapa hal singkat di sini: ${url}`}</div>
                {p.wa ? <a className="btn full wa" style={{ minHeight: 56 }} target="_blank" rel="noopener" href={waUrl(p.wa, `Halo ${depan(p.nama)}, mohon lengkapi beberapa hal singkat di sini supaya saya bisa mengenalkan Anda ke orang yang tepat: ${url}`)}>Kirim lewat WhatsApp</a>
                  : <p className="sub">Nomor WhatsApp belum ada. Salin link di atas.</p>}
              </>
            ) : (
              <form action={buatLinkIsi}><input type="hidden" name="p" value={p.id} /><button className="btn full wa" style={{ marginTop: 20, minHeight: 56 }}>Buat link isi sendiri</button></form>
            )
          ) : (
            <CatatSaya key={`${p.id}-${cara}`} p={{ id: p.id, nama: p.nama, bisnis: p.bisnis }} dua={cara === "dua"} aiAktif={aiAktif()} transkripAktif={transkripAktif()}
              sudah={Object.fromEntries(KOLOM_PROFIL_CATAT.map(([k]) => [k, p[k] ?? ""]).filter(([, v]) => v))} />
          )}
        </>
      )}
    </div>
  );
}
