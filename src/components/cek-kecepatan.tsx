"use client";
import { useState } from "react";

type Baris = [string, number];
const HALAMAN: [string, string][] = [["Asisten", "/"], ["Simpul", "/simpul"], ["121", "/121"], ["Network", "/network"], ["Pengaturan", "/pengaturan"]];
const detik = (ms: number) => `${(ms / 1000).toFixed(2).replace(".", ",")} dtk`;

async function ukur(url: string) {
  const t = performance.now();
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
  await r.clone().text();
  return { ms: performance.now() - t, r };
}

/** Mengukur dari HP Coach sendiri, supaya bagian yang lambat terlihat dari angka, bukan dugaan. */
export function CekKecepatan() {
  const [jalan, setJalan] = useState("");
  const [baris, setBaris] = useState<Baris[]>([]);
  const [info, setInfo] = useState("");

  async function mulai() {
    setBaris([]); setInfo("");
    const catat = (b: Baris) => setBaris((x) => [...x, b]);
    try {
      setJalan("Mengukur koneksi…");
      await ukur("/ikon/coach.jpg");
      catat(["Internet HP ke server", (await ukur("/ikon/coach.jpg")).ms]);
      setJalan("Mengukur server…");
      const { r } = await ukur("/api/cek");
      const j = (await r.json()) as { login: number; sambung: number; kueri: number; lokasi: string };
      catat(["Periksa login", j.login]); catat(["Menyambung ke database", j.sambung]); catat(["Satu pertanyaan ke database", j.kueri]);
      for (const [nama, url] of HALAMAN) { setJalan(`Membuka ${nama}…`); catat([`Halaman ${nama}`, (await ukur(url)).ms]); }
      setInfo([j.lokasi && `Lokasi ${j.lokasi}`, r.headers.get("cf-placement") && `server ${r.headers.get("cf-placement")}`, new Date().toLocaleString("id-ID")].filter(Boolean).join(" · "));
    } catch {
      setInfo("Pengukuran terputus. Coba tekan lagi.");
    }
    setJalan("");
  }

  return (
    <details className="card" style={{ marginTop: 16 }}>
      <summary><b>Cek kecepatan</b></summary>
      <p className="sub" style={{ marginTop: 6 }}>Tekan saat Simpul terasa lambat, lalu kirim screenshot hasilnya ke Claude.</p>
      <button type="button" className="btn sm line" style={{ marginTop: 10 }} data-kabar="" disabled={Boolean(jalan)} onClick={mulai}>{jalan || "Ukur sekarang"}</button>
      {baris.length > 0 && (
        <div role="status" style={{ marginTop: 10 }}>
          {baris.map(([nama, ms]) => <div className="row" key={nama} style={{ justifyContent: "space-between" }}><span>{nama}</span><b style={{ color: ms > 2000 ? "var(--redt)" : undefined }}>{detik(ms)}</b></div>)}
        </div>
      )}
      {info && <p className="sub" style={{ marginTop: 8 }}>{info}</p>}
    </details>
  );
}
