import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bacaLink } from "@/lib/bank";
import { alasanUntuk } from "@/lib/pesan-simpul";
import { inisial } from "@/lib/format";
import { Optin, type KartuOptin } from "@/components/optin";
import { LinkTidakBerlaku, Publik } from "@/components/publik";

export const metadata: Metadata = { title: "Perkenalan dari Coach · Simpul", robots: { index: false } };

const depan = (n: string) => n.trim().split(/\s+/)[0];

export default async function HalamanOptin({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await bacaLink(token, "optin");
  if (r.status !== "ok") return <LinkTidakBerlaku status={r.status} />;
  const l = r.link;
  const [m] = l.matchId ? await db.select().from(s.matches).where(eq(s.matches.id, l.matchId)) : [];
  if (!m) return <LinkTidakBerlaku status="tidak_ada" />;
  const [saya] = await db.select().from(s.profiles).where(eq(s.profiles.id, l.sisi === "a" ? m.aId : m.bId));
  const [lain] = await db.select().from(s.profiles).where(eq(s.profiles.id, l.sisi === "a" ? m.bId : m.aId));
  if (["dilewati", "gagal"].includes(m.status)) {
    return <Publik dari={depan(saya.nama)}><div className="box" style={{ textAlign: "center" }}><h2>Perkenalan ini sudah ditutup</h2><p className="muted" style={{ marginTop: 6 }}>Terima kasih. Coach akan mengabari kalau ada perkenalan lain yang cocok.</p></div></Publik>;
  }

  const [a, b] = l.sisi === "a" ? [saya, lain] : [lain, saya];
  // Hanya bagian yang diizinkan pemilik profil. Nomor WhatsApp tidak pernah ditampilkan.
  const izin = new Set(lain.izinBagikan);
  const bidang = [lain.subIndustri, lain.industri].filter(Boolean).join(" · ");
  const baris: [string, string][] = [];
  if (izin.has("Produk dan layanan") && lain.produk) baris.push(["Produk", lain.produk]);
  if (izin.has("Wilayah") && lain.wilayah) baris.push(["Wilayah", lain.wilayah]);
  const tampilNama = izin.has("Nama dan WhatsApp");
  const kartu: KartuOptin = {
    inisial: inisial(lain.bisnis),
    judul: lain.bisnis,
    subjudul: [tampilNama ? lain.nama : null, bidang || null].filter(Boolean).join(" · "),
    alasan: alasanUntuk(l.sisi === "a" ? "a" : "b", m.jalur, a, b),
    baris,
  };

  return (
    <Publik dari={depan(saya.nama)}>
      <Optin token={token} kartu={kartu} namaLain={tampilNama ? depan(lain.nama) : lain.bisnis} />
      <p className="sub" style={{ marginTop: 16 }}>Link ini hanya untuk Anda dan sekali pakai. Data Anda tidak dibagikan sebelum kedua pihak setuju.</p>
    </Publik>
  );
}
