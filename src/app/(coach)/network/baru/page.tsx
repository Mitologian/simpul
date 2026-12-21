import Link from "next/link";
import { headers } from "next/headers";
import { wajibCoach } from "@/lib/auth";
import { daftarBni } from "@/lib/bni-server";
import { IsianBni } from "@/components/isian-bni";
import { buatLinkOrangBaru, tambahOrang } from "@/lib/profil-aksi";
import { SalinLink } from "@/components/salin-link";
import { HARI_BERLAKU } from "@/lib/link";

export default async function Baru({ searchParams }: { searchParams: Promise<{ galat?: string; t?: string }> }) {
  await wajibCoach();
  const sp = await searchParams;
  const bni = await daftarBni();
  const h = await headers();
  const app = process.env.NEXT_PUBLIC_APP_URL || `https://${h.get("x-forwarded-host") ?? h.get("host") ?? "simpul.dedydahlan.com"}`;
  return (
    <div style={{ maxWidth: 560 }}>
      <Link href="/network" className="small">← Network</Link>
      <h1 style={{ marginTop: 8 }}>Tambah orang</h1>
      <div className="card" style={{ marginTop: 12 }}>
        <b>Minta dia isi sendiri</b>
        <p className="sub" style={{ marginTop: 4 }}>Kirim link lewat WhatsApp. Dia menjawab semua pertanyaan, dan profilnya langsung masuk Network saat dikirim, tanpa perlu 121 dulu. Satu link untuk satu orang, berlaku {HARI_BERLAKU} hari.</p>
        {sp.t ? (
          <>
            <SalinLink pesan={`Halo, boleh minta waktunya 3 menit untuk mengisi profil bisnis di sini? Supaya saya bisa mengenalkan Anda ke orang yang tepat: ${app}/i/${sp.t}`} />
            <form action={buatLinkOrangBaru} style={{ marginTop: 10 }}><button className="btn sm line">Buat link untuk orang lain</button></form>
          </>
        ) : (
          <form action={buatLinkOrangBaru}><button className="btn sm wa" style={{ marginTop: 10 }}>Buat link</button></form>
        )}
      </div>
      <div className="sec">Atau isi sendiri</div>
      <form action={tambahOrang} className="card" style={{ marginTop: 8 }}>
        {sp.galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600 }}>Nama wajib diisi.</p>}
        <label className="l" htmlFor="n-nama">Nama</label>
        <input id="n-nama" name="nama" type="text" required autoComplete="off" />
        <label className="l" htmlFor="n-bisnis">Nama bisnis</label>
        <input id="n-bisnis" name="bisnis" type="text" autoComplete="off" />
        <IsianBni daftar={bni} />
        <button className="btn full" style={{ marginTop: 14 }}>Simpan, lalu lengkapi</button>
      </form>
    </div>
  );
}
