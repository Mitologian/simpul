"use client";
import { useState } from "react";

const salinKe = async (teks: string) => {
  try { await navigator.clipboard.writeText(teks); } catch {
    const t = document.createElement("textarea"); t.value = teks; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
  }
};

function IkonSalin({ ok }: { ok: boolean }) {
  return ok
    ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" /></svg>;
}

/**
 * Pesan siap kirim. Ikon salin di pojok kotak pesan menyalin pesan lengkap beserta link.
 * Tombol utama: Salin link (link saja) dan Kirim lewat WhatsApp (dengan pesan).
 */
export function SalinLink({ pesan, link, wa }: { pesan: string; link: string; wa?: string }) {
  const [ok, setOk] = useState<"" | "pesan" | "link">("");
  const tandai = (k: "pesan" | "link") => { setOk(k); setTimeout(() => setOk(""), 2000); };
  return (
    <>
      <div className="wa kotak" style={{ marginTop: 12 }}>
        <button type="button" className="ikon-salin" aria-label="Salin pesan dan link" title="Salin pesan dan link" onClick={async () => { await salinKe(pesan); tandai("pesan"); }}><IkonSalin ok={ok === "pesan"} /></button>
        {pesan}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <button type="button" className="btn sm" onClick={async () => { await salinKe(link); tandai("link"); }}>{ok === "link" ? "Link tersalin" : "Salin link"}</button>
        <a className="btn sm wa" target="_blank" rel="noopener" href={wa ?? `https://wa.me/?text=${encodeURIComponent(pesan)}`}>Kirim lewat WhatsApp</a>
      </div>
      <span role="status" className="sub" style={{ display: "block", minHeight: 0 }}>{ok === "pesan" ? "Pesan dan link tersalin." : ""}</span>
    </>
  );
}
