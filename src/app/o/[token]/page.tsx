import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bacaLink } from "@/lib/bank";
import { koneksiOrang } from "@/lib/koneksi";
import { isiKartu } from "@/lib/koneksi-dasar";
import { Optin, TumpukanKoneksi } from "@/components/optin";
import { LinkTidakBerlaku, Publik } from "@/components/publik";

export const metadata: Metadata = { title: "Koneksi dari Coach Dedy · Simpul", robots: { index: false }, referrer: "no-referrer" };

const depan = (n: string) => n.trim().split(/\s+/)[0];

/** Contoh tampilan dengan data karangan, tanpa database. */
function Contoh() {
  const kartu = (id: string, inisial: string, judul: string, subjudul: string, alasan: string, baris: [string, string][]) => ({ id, namaLain: judul, kartu: { inisial, judul, subjudul, alasan, baris } });
  return (
    <Publik dari="Andi (contoh)">
      <h1 style={{ fontSize: 22, margin: "0 0 12px" }}>Ada 3 koneksi untuk Anda</h1>
      <TumpukanKoneksi lihat token="contoh" awal={{
        terbuka: [
          kartu("1", "KS", "Kemas Sejahtera", "Rina · Kemasan makanan", "Kemas Sejahtera (Kemasan makanan) bisa membantu kebutuhan bisnis Anda.", [["Produk", "Box dan paper bag custom, mulai 500 pcs"], ["Wilayah", "Jabodetabek dan Bandung"]]),
          kartu("2", "LA", "Lintas Armada", "Hendra · Logistik", "Lintas Armada (Logistik) biasa membantu bisnis yang sedang punya rencana seperti Anda.", [["Produk", "Pengiriman rutin antar cabang"], ["Wilayah", "Jawa dan Bali"]]),
          kartu("3", "RI", "Ruang Interior", "Interior komersial", "Ruang Interior (Interior komersial) melayani pembeli yang mirip dengan pembeli Anda tanpa bersaing, jadi bisa saling merujuk.", [["Wilayah", "Jakarta"]]),
        ],
        saya: [{ id: "4", judul: "Solusi Pajak Prima", subjudul: "Konsultan pajak", status: "Sudah dikenalkan" }],
      }} />
    </Publik>
  );
}

/** Halaman publik perkenalan: halaman koneksi pribadi (tetap), atau link satu kartu versi lama. */
export default async function HalamanOptin({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ lihat?: string }> }) {
  const { token } = await params;
  if (token === "contoh") return <Contoh />;
  const k = await bacaLink(token, "koneksi");
  if (k.status === "kedaluwarsa") return <LinkTidakBerlaku status="diganti" />;
  if (k.status === "ok") {
    const [p] = await db.select().from(s.profiles).where(eq(s.profiles.id, k.link.profileId!));
    if (!p || p.dihapusAt) return <LinkTidakBerlaku status="tidak_ada" />;
    const isi = await koneksiOrang(p.id);
    const n = isi.terbuka.length;
    return (
      <Publik dari={depan(p.nama)}>
        {n > 0 && <h1 style={{ fontSize: 22, margin: "0 0 12px" }}>{n > 1 ? `Ada ${n} koneksi untuk Anda` : "Ada satu koneksi untuk Anda"}</h1>}
        <TumpukanKoneksi token={token} awal={isi} lihat={Boolean((await searchParams).lihat)} />
        <p className="sub" style={{ marginTop: 16 }}>Halaman ini khusus untuk Anda, mohon tidak diteruskan. Nomor Anda tidak dibagikan sebelum kedua pihak setuju.</p>
      </Publik>
    );
  }

  const r = await bacaLink(token, "optin");
  if (r.status !== "ok") return <LinkTidakBerlaku status={r.status} />;
  const l = r.link;
  const [m] = l.matchId ? await db.select().from(s.matches).where(eq(s.matches.id, l.matchId)) : [];
  if (!m) return <LinkTidakBerlaku status="tidak_ada" />;
  const [a] = await db.select().from(s.profiles).where(eq(s.profiles.id, m.aId));
  const [b] = await db.select().from(s.profiles).where(eq(s.profiles.id, m.bId));
  const sisi = l.sisi === "a" ? "a" : "b";
  const saya = sisi === "a" ? a : b;
  if (["dilewati", "gagal"].includes(m.status)) {
    return <Publik dari={depan(saya.nama)}><div className="box" style={{ textAlign: "center" }}><h2>Perkenalan ini sudah ditutup</h2><p className="muted" style={{ marginTop: 6 }}>Terima kasih. Coach akan mengabari kalau ada perkenalan lain yang cocok.</p></div></Publik>;
  }
  return (
    <Publik dari={depan(saya.nama)}>
      <Optin token={token} {...isiKartu(sisi, m.jalur, a, b)} />
      <p className="sub" style={{ marginTop: 16 }}>Link ini hanya untuk Anda dan sekali pakai. Data Anda tidak dibagikan sebelum kedua pihak setuju.</p>
    </Publik>
  );
}
