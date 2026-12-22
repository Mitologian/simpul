"use client";
import { useState } from "react";

/** Link kartu nama yang sering dibagikan Coach: buka, salin, atau kirim. */
export function LinkKartu({ daftar }: { daftar: { nama: string; untuk: string; url: string }[] }) {
  const [salin, setSalin] = useState<{ url: string; ok: boolean } | null>(null);
  async function tekan(url: string) {
    try { await navigator.clipboard.writeText(url); setSalin({ url, ok: true }); } catch { setSalin({ url, ok: false }); }
    setTimeout(() => setSalin(null), 2500);
  }
  return (
    <ul className="kp-link">
      {daftar.map((l) => (
        <li key={l.url}>
          <span><b>{l.nama}</b><small>{l.untuk}</small><small className="al">{l.url.replace(/^https?:\/\//, "")}</small></span>
          <div className="row">
            <button type="button" className="btn sm" aria-label={`Salin link ${l.nama}`} onClick={() => tekan(l.url)}>{salin?.url === l.url ? (salin.ok ? "Tersalin" : "Belum bisa") : "Salin"}</button>
            <a className="btn gray sm" aria-label={`Buka ${l.nama}`} href={l.url} target="_blank" rel="noopener">Buka</a>
            <a className="btn gray sm" aria-label={`Kirim ${l.nama} lewat WhatsApp`} href={`https://wa.me/?text=${encodeURIComponent(l.url)}`} target="_blank" rel="noopener">Kirim</a>
          </div>
        </li>
      ))}
    </ul>
  );
}
