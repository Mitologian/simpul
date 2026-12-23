"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { kirimPesan } from "@/lib/chat";
import { PilihFile } from "./pilih-file";
import { Ikon } from "./ikon";
import type { IsiFile } from "@/lib/baca-file";

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean;
  start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type KonstruktorRec = new () => Rec;

const PESAN_GALAT: Record<string, string> = {
  "not-allowed": "Izin mikrofon ditolak. Izinkan mikrofon untuk situs ini di pengaturan browser.",
  "service-not-allowed": "Dikte suara tidak diizinkan di browser ini.",
  "audio-capture": "Mikrofon tidak ditemukan.",
  network: "Dikte suara butuh internet.",
};

/** Tombol tengah: bicara atau ketik ke asisten, boleh melampirkan file. Dikte memakai suara bawaan browser (gratis). */
export function TombolBicara() {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [teks, setTeks] = useState("");
  const [dengar, setDengar] = useState(false);
  const [file, setFile] = useState<IsiFile | null>(null);
  const [galat, setGalat] = useState("");
  const [kirim, setKirim] = useState(false);
  const rec = useRef<Rec | null>(null);
  const dasar = useRef("");
  const dukung = typeof window !== "undefined" && Boolean((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition);

  const henti = () => { try { rec.current?.stop(); } catch {} setDengar(false); };
  const mulai = () => {
    const w = window as unknown as Record<string, KonstruktorRec | undefined>;
    const K = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!K) { setGalat("Browser ini belum mendukung dikte suara. Ketik saja, atau lampirkan file."); return; }
    setGalat("");
    const r = new K();
    r.lang = "id-ID"; r.continuous = true; r.interimResults = true;
    dasar.current = teks.trim();
    r.onresult = (e) => {
      const hasil = Array.from(e.results).map((x) => x[0].transcript).join(" ").replace(/\s+/g, " ").trim();
      setTeks([dasar.current, hasil].filter(Boolean).join(" "));
    };
    r.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") setGalat(PESAN_GALAT[e.error] ?? "Dikte suara gagal. Coba lagi atau ketik."); setDengar(false); };
    r.onend = () => setDengar(false);
    rec.current = r;
    try { r.start(); setDengar(true); } catch { setGalat("Dikte suara gagal dimulai. Coba lagi."); }
  };

  const tutup = () => { rec.current?.abort(); setDengar(false); setBuka(false); setGalat(""); };
  const bukaSheet = () => { setBuka(true); if (dukung) setTimeout(mulai, 0); };

  useEffect(() => {
    const h = () => bukaSheet();
    window.addEventListener("simpul:bicara", h);
    return () => window.removeEventListener("simpul:bicara", h);
  });
  useEffect(() => () => rec.current?.abort(), []);

  const kirimKe = async () => {
    henti();
    if (!teks.trim() && !file) return;
    setKirim(true);
    const f = new FormData();
    f.set("isi", teks.trim());
    if (file) { f.set("lampiranNama", file.nama); f.set("lampiranTeks", file.teks); }
    try {
      await kirimPesan(f);
      setTeks(""); setFile(null); setBuka(false);
      router.push("/?tab=chat");
      router.refresh();
    } catch { setGalat("Gagal mengirim. Coba lagi."); }
    finally { setKirim(false); }
  };

  return (
    <>
      <div><button type="button" className="mic" aria-label="Bicara atau instruksi ke asisten" onClick={bukaSheet}><Ikon n="mic" /></button></div>
      {buka && (
        <div className="sheet-lapis" role="dialog" aria-modal="true" aria-label="Instruksi ke asisten" onClick={(e) => { if (e.target === e.currentTarget) tutup(); }}>
          <div className="sheet">
            <div className="row"><b className="sp">Bicara ke asisten</b><button type="button" className="ib" onClick={tutup} aria-label="Tutup">✕</button></div>
            <textarea rows={4} value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={dukung ? (dengar ? "Mendengarkan… silakan bicara" : "Ketuk mic lalu bicara, atau ketik di sini") : "Ketik instruksi atau pertanyaan"} aria-label="Instruksi" />
            {file && <div className="lamp"><span>Lampiran: <b>{file.nama}</b></span><button type="button" className="x" aria-label="Hapus lampiran" onClick={() => setFile(null)}>×</button></div>}
            {galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600 }}>{galat}</p>}
            <div className="row" style={{ flexWrap: "nowrap" }}>
              {dukung && <button type="button" className={`btn sm ${dengar ? "" : "line"}`} onClick={dengar ? henti : mulai} aria-pressed={dengar}>{dengar ? "● Berhenti" : "Mic"}</button>}
              <PilihFile label="Lampirkan file" onIsi={(f) => { setGalat(""); setFile(f); }} onGalat={(g) => setGalat(g)} />
              <span className="sp" />
              <button type="button" className="btn" onClick={kirimKe} disabled={kirim || (!teks.trim() && !file)}>{kirim ? "Mengirim…" : "Kirim"}</button>
            </div>
            {!dukung && <p className="sub">Dikte suara tidak tersedia di browser ini. Chrome di Android dan komputer mendukungnya.</p>}
          </div>
        </div>
      )}
    </>
  );
}
