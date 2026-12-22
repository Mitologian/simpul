"use client";
import { useRef, useState, useTransition } from "react";
import { jawabKoneksi, jawabOptin } from "@/lib/publik";
import { ALASAN_OPTIN } from "@/lib/optin";
import type { KartuOptin } from "@/lib/koneksi-dasar";

type Jawab = (j: "mau" | "tidak", alasan: string[]) => Promise<{ ok: true } | { ok: false; galat: string[] }>;

/** Satu kartu perkenalan: geser kanan tertarik, geser kiri lewati, atau pakai tombol. */
function KartuGeser({ kartu, jawab, selesai, lihat }: { kartu: KartuOptin; jawab: Jawab; selesai: (j: "mau" | "tidak") => void; lihat?: boolean }) {
  const [alasanBuka, setAlasanBuka] = useState(false);
  const [why, setWhy] = useState<string[]>([]);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, mulai] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  const x0 = useRef<number | null>(null);
  const dx = useRef(0);

  const geser = (t: string) => { if (ref.current) ref.current.style.transform = t; };
  const kirim = (j: "mau" | "tidak", alasan: string[] = []) =>
    mulai(async () => {
      // Pratinjau: kartu tetap bisa dicoba, jawabannya tidak dikirim.
      const r = lihat ? { ok: true as const } : await jawab(j, alasan).catch(() => ({ ok: false as const, galat: ["Koneksi terputus. Coba lagi."] }));
      if (r.ok) selesai(j);
      else { setGalat(r.galat.join(" ")); geser(""); }
    });
  const mau = () => { if (sibuk) return; geser("translateX(130%) rotate(15deg)"); kirim("mau"); };
  const lewati = () => { if (sibuk) return; geser(""); setGalat(null); setAlasanBuka(true); };

  if (alasanBuka)
    return (
      <div className="box">
        <h2>Boleh tahu alasannya?</h2>
        <p className="hint" style={{ marginTop: 6 }}>Tentang {kartu.judul}. Opsional, membantu Coach mencarikan perkenalan yang lebih pas.</p>
        <div className="opts" style={{ marginTop: 10 }}>
          {ALASAN_OPTIN.map((x) => {
            const on = why.includes(x);
            return <button key={x} type="button" aria-pressed={on} className={`opt${on ? " on" : ""}`} onClick={() => setWhy(on ? why.filter((z) => z !== x) : [...why, x])}>{x}</button>;
          })}
        </div>
        {galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 10 }}>{galat}</p>}
        <div className="optb">
          <button type="button" className="btn gray" onClick={() => setAlasanBuka(false)} disabled={sibuk}>Kembali</button>
          <button type="button" className="btn" onClick={() => kirim("tidak", why)} disabled={sibuk}>{sibuk ? "Mengirim…" : "Lewati"}</button>
        </div>
      </div>
    );

  return (
    <>
      <div ref={ref} className="pcard"
        onPointerDown={(e) => { if (e.pointerType === "mouse" || sibuk) return; x0.current = e.clientX; dx.current = 0; e.currentTarget.style.transition = "none"; }}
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
        <button type="button" className="btn" onClick={mau} disabled={sibuk}>{sibuk ? "Mengirim…" : "Tertarik"}</button>
      </div>
      <p className="sub" style={{ textAlign: "center", marginTop: 8 }}>Di HP bisa juga geser kartu: kanan tertarik, kiri lewati.</p>
    </>
  );
}

/** Link satu kartu versi lama, masih berlaku untuk yang sudah terkirim. */
export function Optin({ token, kartu, namaLain }: { token: string; kartu: KartuOptin; namaLain: string }) {
  const [hasil, setHasil] = useState<"mau" | "tidak" | null>(null);
  if (hasil === "mau") return <div className="box" style={{ textAlign: "center" }}><h2>Siap!</h2><p className="muted" style={{ marginTop: 6 }}>Coach akan mengabari dan membuat grup WhatsApp setelah {namaLain} juga setuju.</p></div>;
  if (hasil) return <div className="box" style={{ textAlign: "center" }}><h2>Terima kasih</h2><p className="muted" style={{ marginTop: 6 }}>Jawaban Anda sudah diterima Coach.</p></div>;
  return <KartuGeser kartu={kartu} jawab={(j, x) => jawabOptin(token, j, x)} selesai={setHasil} />;
}

export type Koneksi = { terbuka: { id: string; kartu: KartuOptin; namaLain: string }[]; saya: { id: string; judul: string; subjudul: string; status: string }[] };

/** Halaman koneksi pribadi: tumpukan kartu yang digeser satu per satu, lalu daftar koneksi. */
export function TumpukanKoneksi({ token, awal, lihat }: { token: string; awal: Koneksi; lihat?: boolean }) {
  // Dibekukan saat dibuka, supaya urutan dan hitungan kartu tidak berubah di tengah jalan.
  const [{ terbuka, saya }] = useState(awal);
  const [i, setI] = useState(0);
  const [baru, setBaru] = useState<Koneksi["saya"]>([]);
  const [kabar, setKabar] = useState("");
  const k = terbuka[i];
  const daftar = [...baru, ...saya];
  return (
    <>
      {lihat && <p className="gapb" style={{ marginBottom: 12 }}>Ini pratinjau. Silakan dicoba, jawabannya tidak disimpan.</p>}
      {k ? (
        <>
          {terbuka.length > 1 && <div className="titik" role="img" aria-label={`Kartu ${i + 1} dari ${terbuka.length}`}>{terbuka.map((x, n) => <i key={x.id} className={n < i ? "d" : n === i ? "n" : ""} />)}<span>{i + 1} dari {terbuka.length}</span></div>}
          <div className={`tumpuk${terbuka.length - i > 1 ? " ada" : ""}`}>
            <KartuGeser key={k.id} kartu={k.kartu} lihat={lihat} jawab={(j, x) => jawabKoneksi(token, k.id, j, x)}
              selesai={(j) => {
                if (j === "mau") setBaru((b) => [{ id: k.id, judul: k.kartu.judul, subjudul: k.kartu.subjudul, status: "Jawaban Anda sudah diterima Coach" }, ...b]);
                setKabar(j === "mau" ? `${k.kartu.judul} masuk ke Koneksi saya.` : `${k.kartu.judul} dilewati.`);
                setI(i + 1);
              }} />
          </div>
        </>
      ) : (
        <div className="box" style={{ textAlign: "center" }}>
          <h2>{terbuka.length ? "Selesai, terima kasih!" : "Belum ada kartu baru"}</h2>
          <p className="muted" style={{ marginTop: 6 }}>{baru.length ? "Coach akan membuat grup WhatsApp setelah pihak satunya juga setuju." : "Kalau ada koneksi baru yang cocok, kartunya muncul di halaman ini dan Coach akan mengabari."}</p>
        </div>
      )}
      <p role="status" className="sub" style={{ textAlign: "center", marginTop: 8 }}>{kabar}</p>
      {daftar.length > 0 && (
        <>
          <div className="lab" style={{ marginTop: 22 }}>Koneksi saya <span className="c">{daftar.length}</span></div>
          {daftar.map((x) => <div className="li" key={x.id}><div className="sp"><b>{x.judul}</b>{x.subjudul && <span className="s" style={{ display: "block" }}>{x.subjudul}</span>}<span className="s" style={{ display: "block", color: "var(--redt)", marginTop: 2 }}>{x.status}</span></div></div>)}
        </>
      )}
    </>
  );
}
