"use client";
import { useTransition } from "react";
import { ubahStatusPeluang } from "@/lib/aksi-peluang";

/** Sekali tekan: WhatsApp terbuka dengan ajakan 121, dan kartu pindah ke Sedang ditawarkan. */
export function Tawarkan({ id, wa }: { id: string; wa: string | null }) {
  const [sibuk, mulai] = useTransition();
  const simpan = () => mulai(() => ubahStatusPeluang(id, "ditawarkan"));
  return wa
    ? <a className="btn sm" target="_blank" rel="noopener" href={wa} data-kabar="Masuk Sedang ditawarkan" onClick={simpan} aria-disabled={sibuk}>Tawarkan lewat WhatsApp</a>
    : <button type="button" className="btn sm" data-kabar="Masuk Sedang ditawarkan" onClick={simpan} disabled={sibuk}>Tawarkan</button>;
}
