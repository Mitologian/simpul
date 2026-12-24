"use client";
import { useState } from "react";

type Baris = [string, number];
const HALAMAN: [string, string][] = [
  ["Asisten", "/"], ["Chat asisten", "/?tab=chat"], ["Simpul untuk Coach", "/simpul"], ["Antar network", "/simpul?tab=network"], ["Tim", "/simpul?tab=tim"], ["Simpul pembeli", "/simpul?tab=pembeli"],
  ["121", "/121"], ["Jadwal 121", "/121?tab=jadwal"], ["Referral", "/121?tab=referral"], ["Catatan 121", "/121?tab=catatan"], ["Catat 121", "/catat"],
  ["Network", "/network"], ["Rapikan data", "/network/rapikan"], ["Tambah orang", "/network/baru"], ["Pool pembeli", "/pembeli"], ["Profil saya", "/profil-saya"], ["Kenalan baru", "/profil-saya/kenalan"], ["Pengaturan", "/pengaturan"],
];
const LAMBAT = 1500;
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
  const [ringkas, setRingkas] = useState("");

  async function mulai() {
    setBaris([]); setInfo(""); setRingkas("");
    const catat = (b: Baris) => setBaris((x) => [...x, b]);
    try {
      setJalan("Mengukur koneksi…");
      await ukur("/ikon/coach.jpg");
      catat(["Internet HP ke server", (await ukur("/ikon/coach.jpg")).ms]);
      setJalan("Mengukur server…");
      const { r } = await ukur("/api/cek");
      const j = (await r.json()) as { login: number; sambung: number; kueri: number; lokasi: string; profil?: string; simpul?: string };
      catat(["Periksa login", j.login]); catat(["Menyambung ke database", j.sambung]); catat(["Satu pertanyaan ke database", j.kueri]);
      const semua = [...HALAMAN, ...(j.profil ? [["Profil satu orang", `/network/${j.profil}`]] : []), ...(j.simpul ? [["Detail simpul", `/simpul/${j.simpul}`]] : [])];
      const lama: number[] = [];
      for (const [k, [nama, url]] of semua.entries()) { setJalan(`${k + 1} dari ${semua.length}: ${nama}…`); const { ms } = await ukur(url); lama.push(ms); catat([nama, ms]); }
      const rata = lama.reduce((a, b) => a + b, 0) / lama.length, lewat = lama.filter((x) => x > LAMBAT).length;
      setRingkas(`${lama.length} halaman, rata-rata ${detik(rata)}, paling lama ${detik(Math.max(...lama))}. ${lewat ? `${lewat} halaman di atas ${detik(LAMBAT)}.` : "Semuanya cepat."}`);
      setInfo([j.lokasi && `Lokasi ${j.lokasi}`, r.headers.get("cf-placement") && `server ${r.headers.get("cf-placement")}`, new Date().toLocaleString("id-ID")].filter(Boolean).join(" · "));
    } catch {
      setInfo("Pengukuran terputus. Coba tekan lagi.");
    }
    setJalan("");
  }

  return (
    <details className="card" style={{ marginTop: 16 }}>
      <summary><b>Cek kecepatan</b></summary>
      <p className="sub" style={{ marginTop: 6 }}>Membuka semua halaman satu per satu dari HP ini dan mencatat waktunya, sekitar 20 detik. Kirim screenshot hasilnya ke Claude.</p>
      <button type="button" className="btn sm line" style={{ marginTop: 10 }} data-kabar="" disabled={Boolean(jalan)} onClick={mulai}>{jalan || "Ukur sekarang"}</button>
      {ringkas && <p role="status" style={{ marginTop: 10, fontWeight: 600 }}>{ringkas}</p>}
      {baris.length > 0 && (
        <div style={{ marginTop: 10 }}>
          {baris.map(([nama, ms]) => <div className="row" key={nama} style={{ justifyContent: "space-between" }}><span>{nama}</span><b style={{ color: ms > LAMBAT ? "var(--redt)" : undefined }}>{detik(ms)}</b></div>)}
        </div>
      )}
      {info && <p className="sub" style={{ marginTop: 8 }}>{info}</p>}
    </details>
  );
}
