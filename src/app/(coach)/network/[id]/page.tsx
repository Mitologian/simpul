import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { daftarSimpul, kolomKosong } from "@/lib/data";
import { DALAM, tgl, depan, waUrl } from "@/lib/format";
import { FORM_DASAR } from "@/lib/form";
import { labelChapter } from "@/lib/bni";
import { janjiTerbuka } from "@/lib/bekal";
import { kabarPeluang } from "@/lib/peluang";
import { tahapPeluang } from "@/lib/tahap-peluang";
import { KartuPeluang } from "@/components/kartu-peluang";
import { selesaiJanji } from "@/lib/aksi-janji";
import { riwayatProfil } from "@/lib/jejak";
import { KELOMPOK } from "@/lib/riwayat-dasar";
import { KirimKoneksi } from "@/components/kirim-koneksi";
import { Riwayat } from "@/components/riwayat";
import { LABEL_STATUS } from "@/components/kartu";

export default async function Profil({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ simpan?: string; diubah?: string; digabung?: string; r?: string; semua?: string }> }) {
  const { simpan, diubah, digabung, r, semua } = await searchParams;
  const { id } = await params;
  const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, id));
  if (!p) notFound();
  const [riwayat, simpul, janji, peluang] = await Promise.all([
    riwayatProfil(p),
    daftarSimpul({ profileId: id }),
    janjiTerbuka(id),
    db.select().from(s.peluang).where(eq(s.peluang.profileId, id)).orderBy(desc(s.peluang.updatedAt)),
  ]);
  const terbuka = peluang.filter((x) => ["baru", "ditawarkan"].includes(tahapPeluang(x)));
  const kabar = await kabarPeluang(terbuka);
  const kosong = kolomKosong(p);
  const baris: [string, string | null][] = [
    ["Bisnis", p.bisnis], ["Industri", [p.industri, p.subIndustri].filter(Boolean).join(" · ") || null], ["Produk", p.produk],
    ["Pembeli ideal", p.pembeliIdeal], ["B2B atau B2C", p.b2], ["Wilayah", p.wilayah], ["Nilai transaksi", p.nilaiTransaksi],
    ["Sedang mencari", p.sedangMencari], ["Urgensi", p.urgensi], ["Mitra Searah", p.mitraSearah], ["Kota", p.kota], ["WhatsApp", p.wa], ["Email", p.email],
  ];
  // Jawaban form tanpa kolom sendiri (butuh, akses, referral, dll), pakai label pertanyaan.
  const d = (p.data ?? {}) as Record<string, unknown>;
  const LABEL: Record<string, string> = { masalah: "Masalah yang disebut", minat: "Tujuan atau minat", layak: "Layak dirujuk", jabatan: "Peran", lama: "Lama usaha", tim: "Ukuran tim", contoh_klien: "Contoh klien", sinyal: "Tanda pembeli butuh", good: "Referral bagus", bad: "Referral tidak cocok", dicari: "Yang dicari persis", butuh: "Sering dibeli", market_baru: "Market baru", kenal: "Punya akses ke", fokus: "Fokus", pemutus: "Pemutus beli", chapter: "Chapter BNI" };
  for (const k of ["masalah", "minat", "layak"]) if (d[k]) baris.push([LABEL[k], String(d[k])]);
  for (const q of FORM_DASAR) {
    const v = d[q.kunci];
    if (q.kolomProfil || v === undefined || v === "" || (Array.isArray(v) && !v.length)) continue;
    baris.push([LABEL[q.kunci] ?? q.teks, Array.isArray(v) ? v.join(", ") : String(v)]);
  }
  // Detail bisnis dari 121 dan impor tracker lama.
  const DETAIL: [string, string, string?][] = [["bread", "Bread"], ["cheese", "Cheese"], ["meat", "Meat"], ["triggerWords", "Kata pemicu"], ["contohKlien", "Contoh klien", "contoh_klien"], ["goodReferral", "Referral bagus", "good"], ["badReferral", "Referral tidak cocok", "bad"], ["siapaDikenal", "Siapa yang dia kenal"], ["cocokKlien", "Cocok jadi klien"], ["catatanBisnis", "Catatan bisnis"]];
  for (const [k, l, ganti] of DETAIL) if (d[k] && !(ganti && d[ganti])) baris.push([l, String(d[k])]);
  if (d.chapter) baris.push(["Chapter BNI", labelChapter(d.chapter, d.region)]);
  return (
    <div style={{ maxWidth: 760 }}>
      <Link prefetch={false} href="/network" className="small">← Network</Link>
      {simpan && <p className="hint" role="status" style={{ marginTop: 8 }}>Catatan tersimpan di riwayat.</p>}
      {diubah && <p className="hint" role="status" style={{ marginTop: 8 }}>Profil diperbarui.</p>}
      {digabung && <p className="hint" role="status" style={{ marginTop: 8 }}>Profil digabung. Semua data pindah ke sini.</p>}
      <h1 style={{ marginTop: 8 }}>{p.nama}</h1>
      <div className="row" style={{ margin: "10px 0 14px" }}>
        {p.klien && <span className="tag">Klien</span>}
        <span className="tag n">{p.kenalCoach ? DALAM[p.kedalaman] : "Belum kenal"}</span>
        <span className="sub">sumber: {p.sumber}</span>
      </div>
      <dl className="kv">{baris.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v ?? <span className="sub">-</span>}</dd></Fragment>)}</dl>
      {kosong.length > 0 && <div className="gapb"><b>Masih kosong:</b> {kosong.join(" · ")}<div style={{ marginTop: 8 }}><Link prefetch={false} className="btn sm line" href={`/catat?p=${p.id}&cara=saya`}>Lengkapi profil</Link></div></div>}
      <div className="row" style={{ marginTop: 16 }}>
        <Link prefetch={false} className="btn sm" href={`/network/${p.id}/ubah`}>Ubah data</Link>
        {p.kenalCoach && <Link prefetch={false} className="btn sm line" href={`/network/${p.id}/bekal`}>Bekal 121</Link>}
        {p.kenalCoach && <Link prefetch={false} className="btn sm line" href={`/network/${p.id}/sesi`}>Catat 121</Link>}
        {p.kenalCoach && <Link prefetch={false} className="btn sm line" href={`/121?tab=jadwal&p=${p.id}`}>Jadwalkan</Link>}
        {p.wa && <a className="btn sm wa" target="_blank" rel="noopener" href={waUrl(p.wa, `Halo ${depan(p.nama)}, apa kabar bisnisnya?`)}>WhatsApp</a>}
      </div>
      {terbuka.length > 0 && <>
        <div className="lab" style={{ marginTop: 20 }}>Peluang untuk Coach <span className="c">{terbuka.length}</span></div>
        <div style={{ display: "grid", gap: 10 }}>{terbuka.map((x) => <KartuPeluang key={x.id} x={x} p={p} kabar={kabar.get(x.id)} tanpaNama />)}</div>
      </>}
      {janji.length > 0 && <>
        <div className="lab" style={{ marginTop: 20 }}>Janji Coach <span className="c">{janji.length}</span></div>
        {janji.map(({ x }) => (
          <form key={x.id} action={selesaiJanji.bind(null, x.id)} className="li">
            <div className="sp"><b>{x.teks}</b><span className="s">{x.jenis === "gantung" ? "menggantung" : "janji"} · batas {tgl(x.batas)}</span></div>
            <button className="btn sm line">Selesai</button>
          </form>
        ))}
      </>}
      <div className="lab" style={{ marginTop: 20 }}>Simpul dan intro <span className="c">{simpul.length}</span></div>
      <KirimKoneksi p={p} simpul={simpul} />
      {simpul.map(({ m, a, b }) => {
        const lain = m.aId === id ? b : a;
        return <Link prefetch={false} className="li" key={m.id} href={`/simpul/${m.id}`} style={{ textDecoration: "none", color: "inherit" }}><div className="av">{depan(lain.nama)[0]}</div><div className="sp"><b>{lain.bisnis}</b><span className="s">{LABEL_STATUS[m.status] ?? m.status} · skor {m.skor}</span></div></Link>;
      })}
      {simpul.length === 0 && <p className="sub">Belum ada.</p>}
      <Riwayat isi={riwayat} pid={p.id} pilih={KELOMPOK.some(([k]) => k === r) ? r : ""} semua={semua === "1"} />
    </div>
  );
}
