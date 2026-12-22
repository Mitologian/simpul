// Semua halaman Coach butuh login dan data terbaru, jadi tidak pernah dirender saat build.
export const dynamic = "force-dynamic";
import Link from "next/link";
import { wajibCoach } from "@/lib/auth";
import { jumlahAntrean } from "@/lib/data";
import { Ikon } from "@/components/ikon";
import { Tabs, BottomNav } from "@/components/nav";

export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  await wajibCoach();
  const antrean = await jumlahAntrean();
  return (
    <>
      <header className="top">
        <div className="tr">
          <Link className="logo" href="/"><i>●●</i>Simpul</Link>
          <Tabs antrean={antrean} />
          <span className="sp" />
          <Link className="btn sm desk" href="/catat" style={{ minHeight: 40 }}>● Catat 121</Link>
          <details className="menu">
            <summary className="av foto" aria-label="Menu lainnya">
              {/* eslint-disable-next-line @next/next/no-img-element -- foto kecil statis, tanpa optimasi gambar di Workers */}
              <img src="/ikon/coach.jpg" alt="" width={38} height={38} /></summary>
            <div className="dd">
              <a href="/hi" target="_blank" rel="noopener"><Ikon n="kartu" /><span>Buka kartu nama<small>Tampilan yang dilihat tamu</small></span></a>
              <Link href="/profil-saya"><Ikon n="profil" /><span>Profil saya<small>Ubah isi dan salin link</small></span></Link>
              <Link href="/profil-saya/kenalan"><Ikon n="kenalan" /><span>Kenalan baru<small>Orang yang mengisi kartu nama</small></span></Link>
              <Link href="/pengaturan"><Ikon n="atur" /><span>Pengaturan<small>Riset harian, pertanyaan form</small></span></Link>
            </div>
          </details>
        </div>
      </header>
      <main>{children}</main>
      <BottomNav antrean={antrean} />
    </>
  );
}
