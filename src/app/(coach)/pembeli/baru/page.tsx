import Link from "next/link";
import { headers } from "next/headers";
import { wajibCoach } from "@/lib/auth";
import { buatLinkPembeli } from "@/lib/aksi-pembeli";
import { SalinLink } from "@/components/salin-link";
import { HARI_BERLAKU } from "@/lib/link";

export default async function PembeliBaru({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  await wajibCoach();
  const { t } = await searchParams;
  const h = await headers();
  const app = process.env.NEXT_PUBLIC_APP_URL || `https://${h.get("x-forwarded-host") ?? h.get("host") ?? "simpul.dedydahlan.com"}`;
  return (
    <div style={{ maxWidth: 560 }}>
      <Link prefetch={false} href="/pembeli" className="small">← Pool pembeli</Link>
      <h1 style={{ marginTop: 8 }}>Tambah pembeli</h1>
      <div className="card" style={{ marginTop: 12 }}>
        <b>Link untuk diisi dia</b>
        <p className="sub" style={{ marginTop: 4 }}>Untuk satu orang, sekitar 2 menit. Isinya masuk ke pool pembeli, bukan Network. Berlaku {HARI_BERLAKU} hari, sekali pakai.</p>
        {t ? (
          <>
            <SalinLink link={`${app}/i/${t}`} pesan={`Halo, boleh minta waktunya 2 menit untuk mengisi kebutuhan pembelian perusahaan Anda di sini? Supaya saya bisa mencarikan penyedia yang tepat dari jaringan saya.\n\n${app}/i/${t}`} />
            <form action={buatLinkPembeli} style={{ marginTop: 10 }}><button className="btn sm line">Buat link untuk orang lain</button></form>
          </>
        ) : (
          <form action={buatLinkPembeli}><button className="btn sm wa" style={{ marginTop: 10 }}>Buat link</button></form>
        )}
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <b>Saya isi sendiri</b>
        <p className="sub" style={{ marginTop: 4 }}>Pertanyaan yang sama dengan link, dijawab Coach lewat pilihan.</p>
        <Link prefetch={false} className="btn sm line" style={{ marginTop: 10 }} href="/pembeli/isi">Mulai mengisi</Link>
      </div>
    </div>
  );
}
