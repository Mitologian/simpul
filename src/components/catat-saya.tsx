"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { COCOK, KOLOM_PROFIL_CATAT, KOLOM_SESI, KOSONG, type HasilCatat } from "@/lib/catat";
import { hariIni } from "@/lib/format";
import { MAKS_ISI } from "@/lib/sesi-dasar";
import { PilihFile } from "./pilih-file";
import { CatatOpsi } from "./catat-opsi";
import type { Pertanyaan } from "@/lib/form";
import { ekstrakCatatan, simpanCatatan, type SimpanCatat } from "@/lib/aksi-catat";

type Sumber = SimpanCatat["sumber"] | "opsi";
const SUMBER: Record<Props["mode"], [Sumber, string][]> = {
  profil: [["opsi", "Pilih opsi"], ["manual", "Ketik semua kolom"]],
  file: [["zoom", "Tempel / upload file"], ["brief", "Brief suara"], ["rekam", "Rekam obrolan"]],
};
const POTONG_MS = 10 * 60 * 1000; // rekaman dipotong per 10 menit supaya tiap file kecil

type Props = {
  p: { id: string; nama: string; bisnis: string };
  /** "profil": hanya melengkapi profil. "file": pertemuan baru dari file atau rekaman, profil ikut terisi. */
  mode: "profil" | "file";
  /** Setelah profil tersimpan, lanjut ke isi pertemuan. */
  balik: boolean;
  aiAktif: boolean;
  transkripAktif: boolean;
  /** Isi profil saat ini, sebagai petunjuk di form cek. */
  sudah: Record<string, string>;
  /** Pertanyaan pilihan untuk mode "Pilih opsi". */
  bank: Pertanyaan[];
};

const depan = (n: string) => n.trim().split(/\s+/)[0];
const menit = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

export function CatatSaya({ p, mode, balik, aiAktif, transkripAktif, sudah, bank }: Props) {
  const router = useRouter();
  const [tahap, setTahap] = useState<"awal" | "rekam" | "proses" | "cek">("awal");
  const [sumber, setSumber] = useState<Sumber>(mode === "file" ? "zoom" : "opsi");
  const [izin, setIzin] = useState(false);
  const [tempel, setTempel] = useState("");
  const [namaFile, setNamaFile] = useState("");
  const [status, setStatus] = useState("");
  const [galat, setGalat] = useState("");
  const [lama, setLama] = useState(0);
  const [transkrip, setTranskrip] = useState("");
  const [h, setH] = useState<HasilCatat>(KOSONG);
  const [tanggal, setTanggal] = useState(hariIni);
  const [ref, setRef] = useState({ masuk: false, keluar: false });
  const [sibuk, mulai] = useTransition();

  const rec = useRef<{ stream: MediaStream; mr: MediaRecorder | null; mulai: number; potong: ReturnType<typeof setTimeout> | null; antre: Promise<void>; teks: string[]; selesai: boolean; batal: boolean } | null>(null);

  useEffect(() => {
    if (tahap !== "rekam") return;
    const t = setInterval(() => setLama(Date.now() - (rec.current?.mulai ?? Date.now())), 500);
    return () => clearInterval(t);
  }, [tahap]);
  useEffect(() => () => rec.current?.stream.getTracks().forEach((t) => t.stop()), []);

  const kirimPotongan = async (blob: Blob, ke: number) => {
    const f = new FormData();
    f.append("file", blob, blob.type.includes("mp4") ? `rekaman-${ke}.mp4` : `rekaman-${ke}.webm`);
    f.append("p", p.id);
    const r = await fetch("/api/catat/transkrip", { method: "POST", body: f });
    const j = (await r.json().catch(() => ({}))) as { teks?: string; galat?: string };
    if (!r.ok) throw new Error(j.galat ?? "Transkripsi gagal");
    return j.teks ?? "";
  };

  const rekamPotongan = () => {
    const r = rec.current!;
    const tipe = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    const mr = new MediaRecorder(r.stream, { ...(tipe ? { mimeType: tipe } : {}), audioBitsPerSecond: 32000 });
    const bagian: Blob[] = [];
    const ke = r.teks.length;
    r.teks.push("");
    mr.ondataavailable = (e) => e.data.size && bagian.push(e.data);
    mr.onstop = () => {
      if (r.batal) return;
      const blob = new Blob(bagian, { type: mr.mimeType });
      r.antre = r.antre.then(async () => { r.teks[ke] = await kirimPotongan(blob, ke); });
      if (!r.selesai) rekamPotongan();
    };
    mr.start();
    r.mr = mr;
    r.potong = setTimeout(() => mr.state === "recording" && mr.stop(), POTONG_MS);
  };

  const mulaiRekam = async () => {
    setGalat("");
    if (sumber === "rekam" && !izin) { setGalat(`Centang dulu bahwa ${depan(p.nama)} tahu dan setuju direkam.`); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      rec.current = { stream, mr: null, mulai: Date.now(), potong: null, antre: Promise.resolve(), teks: [], selesai: false, batal: false };
      rekamPotongan();
      setLama(0);
      setTahap("rekam");
    } catch {
      setGalat("Mikrofon tidak bisa dibuka. Izinkan akses mikrofon di browser, lalu coba lagi.");
    }
  };

  const isiDariTranskrip = async (t: string) => {
    setTranskrip(t);
    if (aiAktif && t.trim()) {
      setStatus("AI mengisi kolom…");
      const r = await ekstrakCatatan(p.id, t);
      setH(r.hasil);
      if (r.galat) setGalat(r.galat);
    }
    setTahap("cek");
  };

  const selesaiRekam = async () => {
    const r = rec.current;
    if (!r) return;
    r.selesai = true;
    if (r.potong) clearTimeout(r.potong);
    const berhenti = new Promise<void>((ok) => { if (r.mr && r.mr.state !== "inactive") { r.mr.addEventListener("stop", () => ok(), { once: true }); r.mr.stop(); } else ok(); });
    setTahap("proses");
    setStatus("Menyalin suara jadi teks…");
    await berhenti;
    r.stream.getTracks().forEach((t) => t.stop());
    // Tunggu antrean upload (onstop menambah antrean sebelum event stop berikutnya selesai).
    await new Promise((ok) => setTimeout(ok, 0));
    try {
      await r.antre;
      await isiDariTranskrip(r.teks.join("\n").trim());
    } catch (e) {
      setGalat(`${e instanceof Error ? e.message : "Transkripsi gagal"}. Isi kolom secara manual.`);
      setTahap("cek");
    }
  };

  const batalRekam = () => {
    const r = rec.current;
    if (r) { r.batal = true; r.selesai = true; if (r.potong) clearTimeout(r.potong); r.mr?.stop(); r.stream.getTracks().forEach((t) => t.stop()); }
    setTahap("awal");
  };

  const mulaiTombol = () => {
    if (sumber === "manual") { setTahap("cek"); return; }
    if (sumber === "zoom") { setTahap("proses"); void isiDariTranskrip(tempel); return; }
    void mulaiRekam();
  };

  const simpan = (lanjut: SimpanCatat["lanjut"]) =>
    mulai(async () => {
      const r = await simpanCatatan({ ...h, profileId: p.id, sumber: sumber === "opsi" ? "manual" : sumber, transkrip, refMasuk: ref.masuk, refKeluar: ref.keluar, lanjut, tanggal, hanyaProfil: mode === "profil" });
      if (r.ok) router.push(r.ke);
      else setGalat(r.galat);
    });

  const ubah = (grup: "profil" | "sesi", k: string, v: string) => setH((x) => ({ ...x, [grup]: { ...x[grup], [k]: v }, ragu: x.ragu.filter((r) => r !== k) }));

  if (tahap === "rekam")
    return (
      <div className="rekam" role="region" aria-label="Sedang merekam">
        <div className="row"><small className="sp" style={{ opacity: 0.85 }}>Merekam · {p.nama}</small><button type="button" className="btn sm white" onClick={batalRekam}>Batal</button></div>
        <p className="live"><span>{sumber === "brief" ? "Ceritakan hasil 121: bisnisnya, pembeli idealnya, siapa yang dia kenal, dan langkah berikutnya." : "Ngobrol seperti biasa. Simpul mencatat di belakang."}</span></p>
        <div className="wv" aria-hidden="true">{Array.from({ length: 30 }, (_, i) => <i key={i} style={{ height: 10 + Math.round(Math.abs(Math.sin(i * 1.7)) * 26), animationDelay: `${(i % 7) * 0.09}s` }} />)}</div>
        <div style={{ textAlign: "center", fontWeight: 800, fontSize: 24 }} aria-live="off">{menit(lama)}</div>
        <button type="button" className="stop" onClick={selesaiRekam} aria-label="Selesai merekam"><i /></button>
        <p style={{ textAlign: "center", opacity: 0.85, fontSize: 13 }}>Tap untuk selesai. AI mengisi kolom setelah rekaman selesai.</p>
      </div>
    );

  if (tahap === "proses")
    return <div className="card" style={{ marginTop: 20, textAlign: "center" }} aria-live="polite"><b>{status || "Memproses…"}</b><p className="sub" style={{ marginTop: 4 }}>Biasanya kurang dari satu menit.</p></div>;

  if (tahap === "cek") {
    const baris = (grup: "profil" | "sesi", k: string, label: string, ph?: string) => {
      const v = h[grup][k] ?? "";
      const ragu = h.ragu.includes(k);
      return (
        <div key={k} className={`fl${ragu ? " ragu" : v ? "" : " kosong"}`}>
          <div>
            <label className="k" htmlFor={`c-${k}`}>{label}{ragu ? " · AI ragu" : ""}</label>
            <input id={`c-${k}`} type="text" value={v} placeholder={sudah[k] ? `Sudah ada: ${sudah[k]}` : ph ?? "Belum ada"} onChange={(e) => ubah(grup, k, e.target.value)} />
          </div>
          {ragu && <button type="button" className="okb" onClick={() => setH((x) => ({ ...x, ragu: x.ragu.filter((r) => r !== k) }))}>Benar</button>}
        </div>
      );
    };
    return (
      <div style={{ marginTop: 16 }}>
        <h2>Cek hasil · {depan(p.nama)}</h2>
        <p className="hint" style={{ marginTop: 6 }}>Kuning artinya AI ragu. Kolom kosong boleh dibiarkan.</p>
        {galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 8 }}>{galat}</p>}
        {mode === "file" && (
          <div className="card" style={{ marginTop: 12 }}>
            <label className="l" htmlFor="c-tgl" style={{ marginTop: 0 }}>Tanggal 121</label>
            <input id="c-tgl" type="date" value={tanggal} max={hariIni()} onChange={(e) => setTanggal(e.target.value)} />
            <label className="l" htmlFor="c-dibahas">Apa yang dibahas?</label>
            <textarea id="c-dibahas" rows={9} maxLength={MAKS_ISI} value={h.dibahas} onChange={(e) => setH({ ...h, dibahas: e.target.value })} />
            <label className="l" htmlFor="c-next">What&apos;s next? Langkah berikutnya</label>
            <input id="c-next" type="text" value={h.nextStep} onChange={(e) => setH({ ...h, nextStep: e.target.value })} />
          </div>
        )}
        <details open={mode === "profil"} style={{ marginTop: 14 }}>
        <summary className="small">{mode === "file" ? `Data profil yang ikut terisi (${Object.values({ ...h.profil, ...h.sesi }).filter(Boolean).length})` : "Semua kolom profil"}</summary>
        <div className="sec">Profil bisnis</div>
        <div className="card">{KOLOM_PROFIL_CATAT.map(([k, l]) => baris("profil", k, l))}</div>
        <div className="sec">Detail bisnis</div>
        <div className="card">{KOLOM_SESI.map(([k, l, d]) => baris("sesi", k, l, d))}</div>
        </details>
        {transkrip && <details style={{ marginTop: 10 }}><summary className="small">Lihat transkrip</summary><p className="sub" style={{ marginTop: 6, whiteSpace: "pre-line" }}>{transkrip}</p></details>}
        <div className="sec">Bagian Coach</div>
        <div className="card">
          <label className="l" htmlFor="c-kenal" style={{ marginTop: 0 }}>Siapa yang dia kenal</label>
          <textarea id="c-kenal" rows={2} value={h.siapaDikenal} onChange={(e) => setH({ ...h, siapaDikenal: e.target.value })} />
          <label className="l" id="c-cocok">Cocok jadi klien?</label>
          <div className="opts" role="radiogroup" aria-labelledby="c-cocok">
            {COCOK.map((x) => <button key={x} type="button" role="radio" aria-checked={h.cocokJadiKlien === x} className={`opt${h.cocokJadiKlien === x ? " on" : ""}`} onClick={() => setH({ ...h, cocokJadiKlien: h.cocokJadiKlien === x ? "" : x })}>{x[0].toUpperCase() + x.slice(1)}</button>)}
          </div>
          {mode === "file" && <div className="row" style={{ marginTop: 10, gap: 14 }}>
            <label className="row small"><input type="checkbox" checked={ref.masuk} onChange={(e) => setRef({ ...ref, masuk: e.target.checked })} /> Dia pernah kasih saya referral</label>
            <label className="row small"><input type="checkbox" checked={ref.keluar} onChange={(e) => setRef({ ...ref, keluar: e.target.checked })} /> Saya pernah kasih dia referral</label>
          </div>}
        </div>
        <div className="row" style={{ marginTop: 16, flexWrap: "nowrap" }}>
          {mode === "file" && <button type="button" className="btn gray sp" disabled={sibuk} onClick={() => simpan("jadwal")}>Simpan & jadwalkan</button>}
          <button type="button" className="btn sp" disabled={sibuk} onClick={() => simpan(balik && mode === "profil" ? "sesi" : "")}>{sibuk ? "Menyimpan…" : "Simpan"}</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <label className="l" id="c-sumber">Sumber</label>
      <div className="chips" role="radiogroup" aria-labelledby="c-sumber">
        {SUMBER[mode].map(([k, t]) => {
          const mati = (k === "brief" || k === "rekam") && !transkripAktif;
          return <button key={k} type="button" role="radio" aria-checked={sumber === k} className={sumber === k ? "on" : ""} disabled={mati} onClick={() => setSumber(k)}>{t}</button>;
        })}
      </div>
      {!transkripAktif && (sumber === "brief" || sumber === "rekam") && <p className="sub" style={{ marginTop: 6 }}>Rekam suara aktif setelah kunci transkripsi (OpenAI) dipasang.</p>}
      {sumber === "rekam" && <label className="row small" style={{ marginTop: 12 }}><input type="checkbox" checked={izin} onChange={(e) => setIzin(e.target.checked)} /> {depan(p.nama)} tahu dan setuju direkam</label>}
      {sumber === "zoom" && (
        <>
          <div className="row" style={{ marginTop: 12 }}>
            <PilihFile onIsi={(f) => { setGalat(""); setNamaFile(f.nama); setTempel(f.teks); if (f.terpotong) setGalat("File panjang, hanya 60.000 huruf pertama yang dibaca."); }} onGalat={setGalat} />
            <span className="sub">{namaFile ? `Dari file: ${namaFile}` : "txt, csv, docx, atau pdf. Atau tempel teks di bawah."}</span>
          </div>
          <textarea style={{ marginTop: 8 }} rows={6} value={tempel} onChange={(e) => { setTempel(e.target.value); if (!e.target.value) setNamaFile(""); }} placeholder="Tempel transkrip Zoom, Google Meet, catatan, atau isi file di sini" aria-label="Transkrip atau isi file" />
        </>
      )}
      {!aiAktif && sumber !== "manual" && <p className="sub" style={{ marginTop: 6 }}>Asisten AI belum aktif, jadi kolom diisi manual setelah transkrip jadi.</p>}
      {sumber === "opsi" && <CatatOpsi profileId={p.id} nama={depan(p.nama)} bank={bank} aiAktif={aiAktif} balik={balik} />}
      {sumber === "manual" && <p className="sub" style={{ marginTop: 10 }}>Semua kolom diketik satu per satu, seperti tracker lama.</p>}
      {galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 10 }}>{galat}</p>}
      {sumber !== "opsi" && <button type="button" className="btn full" style={{ marginTop: 20, minHeight: 56, fontSize: 16 }} onClick={mulaiTombol} disabled={sumber === "zoom" && !tempel.trim()}>
        {sumber === "zoom" ? "Proses dengan AI" : sumber === "manual" ? "Buka form" : "● Mulai rekam"}
      </button>}
    </>
  );
}
