"use client";
import { useEffect, useRef, useState } from "react";

const JARAK = 240;

/**
 * Tombol lompat ke atas dan ke bawah, muncul hanya kalau halamannya memang panjang.
 * `pesan` = id pesan terakhir: setiap berganti, layar pindah ke pertanyaan terakhir supaya jawabannya terbaca dari awal.
 * `awal` = id pesan teratas: saat chat lama dibuka, layar tetap di batas antara chat lama dan yang tadi dibaca.
 */
export function Lompat({ pesan, awal }: { pesan?: string; awal?: string }) {
  const teratas = useRef(awal);
  const [arah, setArah] = useState({ atas: false, bawah: false });

  useEffect(() => {
    if (!pesan) return;
    const milik = document.querySelectorAll(".chatl .bub.me");
    (milik[milik.length - 1] ?? document.querySelector(".chatl .bub:last-of-type"))?.scrollIntoView({ block: "start" });
  }, [pesan]);

  useEffect(() => {
    const tadi = teratas.current;
    teratas.current = awal;
    if (tadi && awal && tadi !== awal) document.getElementById(`c-${tadi}`)?.scrollIntoView({ block: "center" });
  }, [awal]);

  useEffect(() => {
    const cek = () => {
      const sisa = document.documentElement.scrollHeight - innerHeight - scrollY;
      const x = { atas: scrollY > JARAK, bawah: sisa > JARAK };
      setArah((l) => (l.atas === x.atas && l.bawah === x.bawah ? l : x));
    };
    cek();
    const ubah = new ResizeObserver(cek);
    ubah.observe(document.querySelector("main") ?? document.body);
    addEventListener("scroll", cek, { passive: true });
    return () => { ubah.disconnect(); removeEventListener("scroll", cek); };
  }, []);

  const ke = (top: number) => scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  return (
    <div className={`lompat${pesan === undefined ? "" : " chat"}`}>
      <div>
        {arah.atas && <button type="button" aria-label="Ke paling atas" title="Ke paling atas" onClick={() => ke(0)}>↑</button>}
        {arah.bawah && <button type="button" aria-label="Ke paling bawah" title="Ke paling bawah" onClick={() => ke(document.documentElement.scrollHeight)}>↓</button>}
      </div>
    </div>
  );
}
