"use client";
import { useRef, useState } from "react";
import { bacaFile, TERIMA, type IsiFile } from "@/lib/baca-file";

/** Tombol pilih file. Isi file dibaca di browser lalu diserahkan sebagai teks. */
export function PilihFile({ onIsi, onGalat, label = "Upload file", className = "btn sm line", ikon }: {
  onIsi: (f: IsiFile) => void;
  onGalat: (pesan: string) => void;
  label?: string;
  className?: string;
  ikon?: React.ReactNode;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [baca, setBaca] = useState(false);
  return (
    <>
      <input ref={ref} type="file" accept={TERIMA} hidden aria-hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setBaca(true);
          try { onIsi(await bacaFile(f)); }
          catch (x) { onGalat(x instanceof Error ? x.message : "File tidak bisa dibaca"); }
          finally { setBaca(false); }
        }} />
      <button type="button" className={className} disabled={baca} aria-busy={baca} aria-label={ikon ? label : undefined} title={ikon ? label : undefined} onClick={() => ref.current?.click()}>
        {baca ? "Membaca…" : ikon ?? label}
      </button>
    </>
  );
}
