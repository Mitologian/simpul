// Semua halaman Coach butuh login dan data terbaru, jadi tidak pernah dirender saat build.
export const dynamic = "force-dynamic";
import { Suspense } from "react";
import Link from "next/link";
import { wajibCoach } from "@/lib/auth";
import { jumlahBaru } from "@/lib/dilihat";
import { Ikon } from "@/components/ikon";
import { Tabs, BottomNav } from "@/components/nav";

const BELUM_TAHU = { coach: 0, network: 0, pembeli: 0 };
/** Angka menu hanya pelengkap: kalau gagal dibaca, menu tetap tampil tanpa angka. */
const angkaMenu = () => jumlahBaru().catch(() => BELUM_TAHU);
const TabsIsi = async () => <Tabs baru={await angkaMenu()} />;
const BottomNavIsi = async () => <BottomNav baru={await angkaMenu()} />;

/** Kerangka halaman tampil begitu login terbukti. Angka di menu menyusul, supaya layar tidak menunggu database. */
export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  await wajibCoach();
  return (
    <>
      <header className="top">
        <div className="tr">
          <Link prefetch={false} className="logo" href="/"><i>●●</i>Simpul</Link>
          <Suspense fallback={<Tabs baru={BELUM_TAHU} />}><TabsIsi /></Suspense>
          <span className="sp" />
          <Link prefetch={false} className="btn sm desk" href="/catat" style={{ minHeight: 40 }}>● Catat 121</Link>
          <details className="menu">
            <summary className="av foto" aria-label="Menu lainnya">
              {/* eslint-disable-next-line @next/next/no-img-element -- foto kecil statis, tanpa optimasi gambar di Workers */}
              <img src="/ikon/coach.jpg" alt="" width={38} height={38} /></summary>
            <div className="dd">
              <a href="/hi" target="_blank" rel="noopener"><Ikon n="kartu" /><span>Buka kartu nama<small>Tampilan yang dilihat tamu</small></span></a>
              <Link prefetch={false} href="/profil-saya"><Ikon n="profil" /><span>Profil saya<small>Ubah isi dan salin link</small></span></Link>
              <Link prefetch={false} href="/profil-saya/kenalan"><Ikon n="kenalan" /><span>Kenalan baru<small>Orang yang mengisi kartu nama</small></span></Link>
              <Link prefetch={false} href="/pengaturan"><Ikon n="atur" /><span>Pengaturan<small>Riset harian, pertanyaan form</small></span></Link>
            </div>
          </details>
        </div>
      </header>
      <main>{children}</main>
      <Suspense fallback={<BottomNav baru={BELUM_TAHU} />}><BottomNavIsi /></Suspense>
    </>
  );
}
