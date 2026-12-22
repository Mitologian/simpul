// Semua halaman Coach butuh login dan data terbaru, jadi tidak pernah dirender saat build.
export const dynamic = "force-dynamic";
import Link from "next/link";
import { wajibCoach } from "@/lib/auth";
import { jumlahAntrean } from "@/lib/data";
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
              <a href="/hi" target="_blank" rel="noopener">Buka kartu nama<small>Tampilan yang dilihat tamu</small></a>
              <Link href="/profil-saya">Profil saya<small>Ubah kartu nama, Biogains, salin link</small></Link>
              <Link href="/profil-saya/kenalan">Kenalan baru<small>Orang yang mengisi kartu nama</small></Link>
              <Link href="/pengaturan">Pengaturan<small>Riset harian, pertanyaan form</small></Link>
            </div>
          </details>
        </div>
      </header>
      <main>{children}</main>
      <BottomNav antrean={antrean} />
    </>
  );
}
