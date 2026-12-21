"use client";
import { useState } from "react";

/** Pesan siap kirim: tombol Salin dan tombol buka WhatsApp (pilih kontak di WhatsApp). */
export function SalinLink({ pesan }: { pesan: string }) {
  const [ok, setOk] = useState(false);
  const salin = async () => {
    try { await navigator.clipboard.writeText(pesan); } catch {
      const t = document.createElement("textarea"); t.value = pesan; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
    }
    setOk(true); setTimeout(() => setOk(false), 2000);
  };
  return (
    <>
      <div className="wa" style={{ marginTop: 12 }}>{pesan}</div>
      <div className="row" style={{ marginTop: 10 }}>
        <button type="button" className="btn sm" onClick={salin}>{ok ? "Tersalin" : "Salin pesan dan link"}</button>
        <a className="btn sm wa" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(pesan)}`}>Kirim lewat WhatsApp</a>
      </div>
    </>
  );
}
