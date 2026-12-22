import Link from "next/link";
import { asc, eq, isNull, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { kolomKosong, KOLOM_INTI } from "@/lib/data";
import { linkIsiSendiri } from "@/lib/aksi";
import { Ikon } from "@/components/ikon";
import { DALAM, depan, waUrl } from "@/lib/format";
import { redirect } from "next/navigation";
import { wajibCoach } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { CatatSaya } from "@/components/catat-saya";
import { IsianBni } from "@/components/isian-bni";
import { cariChapter, labelChapter, namaChapter } from "@/lib/bni";
import { catatChapter, daftarBni } from "@/lib/bni-server";
import { KOLOM_PROFIL_CATAT } from "@/lib/catat";
import { SUMBER_UPDATE } from "@/lib/sesi-dasar";
import { aiAktif } from "@/lib/ai";
import { transkripAktif } from "@/lib/transkrip";
import { bankCatat121 } from "@/lib/aksi-catat";

const CARA = [
  ["saya", "mic", "", "Saya yang isi", "Jawab pilihan, upload catatan, atau rekam. AI merapikan."],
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

/** Orang baru yang belum ada di database, dibuat langsung dari Catat 121. */
async function buatOrang(form: FormData) {
  "use server";
  await wajibCoach();
  const nama = String(form.get("nama") ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
  if (!nama) return;
  const bisnis = String(form.get("bisnis") ?? "").trim().slice(0, 160);
  const bni = form.get("bni") === "1";
  const ketikChapter = bni ? namaChapter(String(form.get("chapter") ?? "")) : "";
  // Pakai ejaan chapter yang sudah terdaftar ("multiply" menjadi "Multiply").
  const chapter = ketikChapter ? cariChapter(await daftarBni(), ketikChapter)?.[0] ?? ketikChapter : "";
  const region = bni && chapter ? String(form.get("region") ?? "").trim().slice(0, 60) : "";
  if (chapter) await catatChapter(chapter, region);
  const [p] = await db.insert(s.profiles).values({
    nama, bisnis: bisnis || "-", kenalCoach: true, kedalaman: 1,
    data: { bni, ...(chapter ? { chapter } : {}), ...(region ? { region } : {}) },
  }).returning({ id: s.profiles.id });
  revalidatePath("/", "layout");
  redirect(`/catat?p=${p.id}&cara=${form.get("cara") || "saya"}`);
}

const cari = (x: string) => x.trim().toLowerCase().replace(/\s+/g, " ");

export default async function Catat({ searchParams }: { searchParams: Promise<{ p?: string; nama?: string; cara?: string; t?: string; simpan?: string }> }) {
  const sp = await searchParams;
  const semua = await db.select().from(s.profiles).where(isNull(s.profiles.dihapusAt)).orderBy(asc(s.profiles.nama));
  const ketik = (sp.nama ?? "").trim();
  const p = semua.find((x) => x.id === sp.p) ?? (ketik ? semua.find((x) => cari(x.nama) === cari(ketik)) : undefined) ?? null;
  const baru = !p && ketik ? ketik : "";
  const bniDaftar = await daftarBni();
  const chap = p ? labelChapter((p.data as Record<string, unknown>)?.chapter, (p.data as Record<string, unknown>)?.region) : "";
  const [hitung] = p ? await db.select({ n: sql<number>`count(*) filter (where ${s.sessions121.sumber} <> ${SUMBER_UPDATE})::int` }).from(s.sessions121).where(eq(s.sessions121.profileId, p.id)) : [];
  const pernah = hitung?.n ?? 0;
  /** Sudah pernah 121: tawarkan catatan singkat dulu, form profil hanya kalau diminta. */
  const pilihDulu = pernah > 0 && !sp.cara;
  const cara = sp.cara ?? "saya";
  const kosong = p ? kolomKosong(p) : [];
  const bank = p && cara !== "dia" && !pilihDulu ? await bankCatat121(p.id) : [];
  const url = sp.t ? `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/i/${sp.t}` : null;

  return (
    <div style={{ maxWidth: 560, margin: "0 auto" }}>
      <div className="row"><h1 className="sp">Catat 121</h1><Link className="ib" href="/" aria-label="Tutup">✕</Link></div>
      <label className="l" htmlFor="nama">Dengan siapa?</label>
      <form action="/catat" className="row" style={{ flexWrap: "nowrap" }}>
        <input id="nama" name="nama" type="text" list="dl-nama" autoComplete="off" defaultValue={p?.nama ?? baru} placeholder="Ketik nama" required />
        <datalist id="dl-nama">{semua.map((x) => <option key={x.id} value={x.nama} label={x.bisnis !== "-" ? x.bisnis : undefined} />)}</datalist>
        {sp.cara && <input type="hidden" name="cara" value={sp.cara} />}
        <button className="btn sm line">Lanjut</button>
      </form>
      <p className="sub" style={{ marginTop: 6 }}>Nama yang sudah ada muncul saat diketik. Nama baru akan dibuatkan profil.</p>
      {baru && (
        <form action={buatOrang} className="card" style={{ marginTop: 10 }}>
          <b>Orang baru: {baru}</b>
          <input type="hidden" name="nama" value={baru} />
          <input type="hidden" name="cara" value={cara} />
          <label className="l" htmlFor="b-bisnis">Nama bisnis</label>
          <input id="b-bisnis" name="bisnis" type="text" placeholder="Nama perusahaan atau brand" />
          <IsianBni daftar={bniDaftar} />
          <button className="btn full" style={{ marginTop: 14 }}>Simpan orang baru dan lanjut</button>
        </form>
      )}
      {p && (
        <>
          <div className="card" style={{ marginTop: 10, display: "flex", gap: 12, alignItems: "center" }}>
            <div className="av">{depan(p.nama)[0]}</div>
            <div className="sp"><b>{p.nama}</b><div className="sub">{p.bisnis} · {DALAM[p.kedalaman]}{chap ? ` · ${chap}` : ""}</div></div>
            <span className="tag y">{KOLOM_INTI.length - kosong.length}/{KOLOM_INTI.length} terisi</span>
          </div>
          {kosong.length > 0 && <div className="gapb"><b>Masih kosong:</b> {kosong.join(" · ")}</div>}
          {pilihDulu ? (
            <div style={{ marginTop: 14 }}>
              <p className="sub">Sudah {pernah} kali 121 dengan {depan(p.nama)}. Cukup catat isi pertemuan kali ini, tidak perlu isi profil lagi.</p>
              <Link className="btn full" style={{ marginTop: 10 }} href={`/network/${p.id}/sesi`}>Catat 121 ke-{pernah + 1}</Link>
              <Link className="btn full line" style={{ marginTop: 8 }} href={`/network/${p.id}/sesi?jenis=luar`}>Catat obrolan di luar 121</Link>
              <Link className="btn full gray" style={{ marginTop: 8 }} href={`/catat?p=${p.id}&cara=saya`}>Lengkapi profil atau upload catatan</Link>
            </div>
          ) : <>
          <label className="l">Siapa yang mengisi?</label>
          {CARA.map(([k, ic, cl, t, s2]) => (
            <Link key={k} scroll={false} href={`/catat?p=${p.id}&cara=${k}`} className={`way${cara === k ? " on" : ""}`} aria-current={cara === k ? "true" : undefined} style={{ textDecoration: "none" }}>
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
            <CatatSaya key={`${p.id}-${cara}`} p={{ id: p.id, nama: p.nama, bisnis: p.bisnis }} dua={cara === "dua"} aiAktif={aiAktif()} transkripAktif={transkripAktif()} bank={bank}
              sudah={Object.fromEntries(KOLOM_PROFIL_CATAT.map(([k]) => [k, p[k] ?? ""]).filter(([, v]) => v))} />
          )}
          </>}
        </>
      )}
    </div>
  );
}
