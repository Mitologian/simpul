"use client";
import { useRef, useState, useTransition } from "react";
import { jawabOptin } from "@/lib/publik";
import { ALASAN_OPTIN } from "@/lib/optin";

export type KartuOptin = { inisial: string; judul: string; subjudul: string; alasan: string; baris: [string, string][] };

export function Optin({ token, kartu, namaLain }: { token: string; kartu: KartuOptin; namaLain: string }) {
  const [tahap, setTahap] = useState<"kartu" | "mau" | "alasan" | "lewat">("kartu");
  const [why, setWhy] = useState<string[]>([]);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, mulai] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const x0 = useRef<number | null>(null);
  const dx = useRef(0);

  const kirim = (j: "mau" | "tidak", alasan: string[] = []) =>
    mulai(async () => {
      const r = await jawabOptin(token, j, alasan);
      if (r.ok) setTahap(j === "mau" ? "mau" : "lewat");
      else { setGalat(r.galat.join(" ")); if (ref.current) ref.current.style.transform = ""; }
    });
  const geser = (t: string) => { if (ref.current) ref.current.style.transform = t; };
  const mau = () => { geser("translateX(130%) rotate(15deg)"); kirim("mau"); };
  const lewati = () => { geser(""); setTahap("alasan"); };

  if (tahap === "mau") return <div className="box" style={{ textAlign: "center" }}><h2>Siap!</h2><p className="muted" style={{ marginTop: 6 }}>Coach akan mengabari dan membuat grup WhatsApp setelah {namaLain} juga setuju.</p></div>;
  if (tahap === "lewat") return <div className="box" style={{ textAlign: "center" }}><h2>Terima kasih</h2><p className="muted" style={{ marginTop: 6 }}>Jawaban Anda sudah diterima Coach.</p></div>;
  if (tahap === "alasan")
    return (
      <div className="box">
        <h2>Boleh tahu alasannya?</h2>
        <p className="hint" style={{ marginTop: 6 }}>Opsional. Membantu Coach mencarikan perkenalan yang lebih pas.</p>
        <div className="opts" style={{ marginTop: 10 }}>
          {ALASAN_OPTIN.map((x) => {
            const on = why.includes(x);
            return <button key={x} type="button" aria-pressed={on} className={`opt${on ? " on" : ""}`} onClick={() => setWhy(on ? why.filter((z) => z !== x) : [...why, x])}>{x}</button>;
          })}
        </div>
        {galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 10 }}>{galat}</p>}
        <div className="optb">
          <button type="button" className="btn gray" onClick={() => setTahap("kartu")} disabled={sibuk}>Kembali</button>
          <button type="button" className="btn" onClick={() => kirim("tidak", why)} disabled={sibuk}>{sibuk ? "Mengirim…" : "Kirim"}</button>
        </div>
      </div>
    );

  return (
    <>
      <div ref={ref} className="pcard"
        onPointerDown={(e) => { if (e.pointerType === "mouse") return; x0.current = e.clientX; dx.current = 0; e.currentTarget.style.transition = "none"; }}
        onPointerMove={(e) => { if (x0.current == null) return; dx.current = e.clientX - x0.current; geser(`translateX(${dx.current}px) rotate(${dx.current / 24}deg)`); }}
        onPointerUp={(e) => { if (x0.current == null) return; e.currentTarget.style.transition = ""; x0.current = null; if (dx.current > 90) mau(); else if (dx.current < -90) lewati(); else geser(""); }}
        onPointerCancel={(e) => { e.currentTarget.style.transition = ""; x0.current = null; geser(""); }}>
        <div className="hd"><div className="av">{kartu.inisial}</div><h2>{kartu.judul}</h2><p>{kartu.subjudul}</p></div>
        <div className="bd">
          <p><b>Kenapa Coach mengenalkan:</b> {kartu.alasan}</p>
          {kartu.baris.map(([k, v]) => <p key={k} className="small"><b>{k}:</b> {v}</p>)}
        </div>
      </div>
      {galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 10 }}>{galat}</p>}
      <div className="optb">
        <button type="button" className="btn gray" onClick={lewati} disabled={sibuk}>Lewati</button>
        <button type="button" className="btn" onClick={mau} disabled={sibuk}>{sibuk ? "Mengirim…" : "Mau kenalan"}</button>
      </div>
      <p className="sub" style={{ textAlign: "center", marginTop: 8 }}>Di HP bisa juga geser kartu: kanan mau, kiri lewati.</p>
    </>
  );
}
