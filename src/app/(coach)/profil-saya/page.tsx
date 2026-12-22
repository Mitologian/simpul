import type { Metadata } from "next";
import Link from "next/link";
import { bacaIsiKartu } from "@/lib/kartu";
import { wajibCoach } from "@/lib/auth";
import { EditorKartu } from "@/components/editor-kartu";

export const metadata: Metadata = { title: "Profil saya · Simpul" };

export default async function ProfilSaya() {
  await wajibCoach();
  const isi = await bacaIsiKartu();
  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>Profil saya</h1>
        <div className="row"><Link className="btn gray sm" href="/profil-saya/kenalan">Kenalan baru</Link><a className="btn line sm" href="/hi" target="_blank" rel="noopener">Buka kartu nama</a></div>
      </div>
      <p className="hint" style={{ marginTop: 6 }}>Isi kartu nama digital dan Biogains Anda. Tamu melihat perubahan setelah Anda menekan Simpan.</p>
      <EditorKartu awal={isi} />
    </>
  );
}
