import Link from "next/link";
import { wajibCoach } from "@/lib/auth";
import { bankUntuk } from "@/lib/form";
import { FORM_PEMBELI, KOLOM_PEMBELI } from "@/lib/pembeli-dasar";
import { FormIsi } from "@/components/form-isi";

export default async function IsiPembeli() {
  await wajibCoach();
  return (
    <div style={{ maxWidth: 560 }}>
      <Link prefetch={false} href="/pembeli/baru" className="small">← Tambah pembeli</Link>
      <h1 style={{ marginTop: 8 }}>Isi pembeli</h1>
      <div className="fwrap" style={{ marginTop: 12 }}>
        <FormIsi token="" bank={bankUntuk(FORM_PEMBELI)} kontak={[...KOLOM_PEMBELI]} mode="pembeli-coach" />
      </div>
      <p className="sub" style={{ marginTop: 12 }}><Link prefetch={false} href="/pembeli">Lihat pool pembeli</Link></p>
    </div>
  );
}
