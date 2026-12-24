import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { bacaIsiKartu } from "@/lib/kartu";
import { wajibCoach } from "@/lib/auth";
import { LinkKartu } from "@/components/link-kartu";
import { EditorKartu } from "@/components/editor-kartu";

export const metadata: Metadata = { title: "Profil saya · Simpul" };

export default async function ProfilSaya() {
  await wajibCoach();
  const [isi, h] = await Promise.all([bacaIsiKartu(), headers()]);
  const app = process.env.NEXT_PUBLIC_APP_URL || `https://${h.get("x-forwarded-host") ?? h.get("host") ?? "simpul.dedydahlan.com"}`;
  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>Profil saya</h1>
        <Link prefetch={false} className="btn gray sm" href="/profil-saya/kenalan">Kenalan baru</Link>
      </div>
      <p className="hint" style={{ marginTop: 6 }}>Isi kartu nama digital dan Biogains Anda. Tamu melihat perubahan setelah Anda menekan Simpan.</p>
      <LinkKartu daftar={[
        { nama: "Kartu nama", untuk: "Untuk semua orang, isi data dulu. Alamat di NFC dan QR", url: "https://hi.dedydahlan.com" },
        { nama: "Kartu nama untuk BNI", untuk: "Isi data dulu, pilihan BNI sudah terisi", url: `${app}/hi/bni` },
        { nama: "Langsung ke Biogains", untuk: "Untuk yang sudah Anda kenal. Tanpa isian, jadi yang membuka tidak tercatat", url: `${app}/hi/biogains` },
      ]} />
      <EditorKartu awal={isi} />
    </>
  );
}
