"use client";
import { useRef, useState, useTransition } from "react";
import { LABEL_KONTAK, bisaTambah, daftarPertanyaan, indeksDari, type Jawaban, type Posisi, type Pertanyaan } from "@/lib/form";
import { simpanIsian, simpanIsianPembeli } from "@/lib/publik";
import { simpanPembeliCoach } from "@/lib/aksi-pembeli";
import { LABEL_PEMBELI } from "@/lib/pembeli-dasar";

type Props = {
  token: string;
  bank: Pertanyaan[];
  /** Kolom kontak yang ditanyakan (pintu 121: hanya yang kosong). */
  kontak: string[];
  awal?: Jawaban;
  /** pembeli: link pembeli korporat. pembeli-coach: Coach mengisi sendiri di halamannya. */
  mode?: "pembeli" | "pembeli-coach";
};

/** Pertanyaan turunan dihapus kalau jawaban asalnya berubah. */
export function hapusTurunan(bank: Pertanyaan[], j: Jawaban, kunci: string) {
  for (const q of bank) {
    const asal = [q.syarat.opsiDari, ...Object.keys(q.syarat.jawaban ?? {})];
    if (asal.includes(kunci) && q.kunci in j) {
      delete j[q.kunci];
      hapusTurunan(bank, j, q.kunci);
    }
  }
}

export function FormIsi({ token, bank, kontak, awal = {}, mode }: Props) {
  const [j, setJ] = useState<Jawaban>(awal);
  const [pos, setPos] = useState<Posisi>({ kunci: null, geser: 0 });
  const [galat, setGalat] = useState<string[]>([]);
  const [selesai, setSelesai] = useState(false);
  const [sibuk, mulai] = useTransition();
  const Q = daftarPertanyaan(bank, j);
  const idx = indeksDari(Q, pos);
  const q = Q[idx];
  const akhir = idx === Q.length - 1;

  const ubah = (k: string, v: Jawaban[string]) => {
    setJ((lama) => {
      const baru = { ...lama, [k]: v };
      if (lama[k] !== v) hapusTurunan(bank, baru, k);
      return baru;
    });
    setGalat([]);
  };
  const lanjut = () => setPos({ kunci: q.kunci, geser: 1 });

  const kirim = () => {
    if (!j.izin || (Array.isArray(j.izin) && !j.izin.length)) { setGalat(["Izin data wajib dicentang"]); return; }
    mulai(async () => {
      const r = mode === "pembeli-coach" ? await simpanPembeliCoach(j) : mode === "pembeli" ? await simpanIsianPembeli(token, j) : await simpanIsian(token, j);
      if (r.ok) setSelesai(true);
      else setGalat(r.galat);
    });
  };

  if (selesai) {
    return (
      <div className="qcard" style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <h2>Terima kasih!</h2>
        <p className="muted">{mode === "pembeli-coach" ? "Pembeli tersimpan di pool pembeli." : mode === "pembeli" ? "Terima kasih, kebutuhan Anda tersimpan. Coach akan menghubungi kalau ada penyedia yang cocok." : "Profil tersimpan. Coach akan menghubungi kalau ada perkenalan yang cocok."}</p>
      </div>
    );
  }
  if (!q) return null;

  return (
    <>
      <div className="prog" role="progressbar" aria-valuemin={1} aria-valuemax={Q.length} aria-valuenow={idx + 1} aria-label="Kemajuan isian">
        <i style={{ width: `${((idx + 1) / Q.length) * 100}%` }} />
      </div>
      <div className="qcard">
        <div className="sub">Pertanyaan {idx + 1} dari {Q.length}</div>
        <h2 id="qh">{q.teks}</h2>
        <Isian q={q} j={j} kontak={kontak} ubah={ubah} lanjut={lanjut} pembeli={Boolean(mode)} />
        <span className="sp" />
        {galat.length > 0 && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600 }}>{galat.join(". ")}</p>}
        <div className="row">
          <button type="button" className="btn gray" onClick={() => setPos({ kunci: q.kunci, geser: -1 })} disabled={idx === 0 || sibuk}>Kembali</button>
          <span className="sp" />
          {akhir
            ? <button type="button" className="btn" onClick={kirim} disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan"}</button>
            : <button type="button" className="btn" onClick={lanjut}>Lanjut</button>}
        </div>
      </div>
    </>
  );
}

type PropsIsian = {
  q: Pertanyaan; j: Jawaban; kontak: string[];
  ubah: (k: string, v: Jawaban[string]) => void; lanjut: () => void;
  /** Coach: simpan jawaban sendiri ke daftar pilihan. */
  tambah?: (q: Pertanyaan, nilai: string, induk?: string) => void;
  /** Form pembeli korporat: label kontak berbeda. */
  pembeli?: boolean;
};

export function Isian(props: PropsIsian) {
  const { q, j, ubah } = props;
  if (!bisaTambah(q)) return <IsianDasar {...props} />;
  const v = j[q.kunci];
  const daftar = Array.isArray(v) ? (v as string[]) : typeof v === "string" && v ? [v] : [];
  const lain = daftar.filter((x) => !q.opsi.includes(x));
  const induk = q.syarat.opsiDari ? (([] as string[]).concat((j[q.syarat.opsiDari] as string | string[]) ?? [])[0]) : undefined;
  return (
    <>
      <IsianDasar {...props} q={{ ...q, opsi: [...q.opsi, ...lain] }} />
      <Lainnya onTambah={(x) => {
        ubah(q.kunci, q.tipe === "multi" ? [...new Set([...daftar, x])] : x);
        props.tambah?.(q, x, induk);
      }} />
    </>
  );
}

function Lainnya({ onTambah }: { onTambah: (v: string) => void }) {
  const [t, setT] = useState("");
  const kirim = () => { const v = t.replace(/\s+/g, " ").trim(); if (v) { onTambah(v); setT(""); } };
  return (
    <div className="row" style={{ flexWrap: "nowrap" }}>
      <input type="text" value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); kirim(); } }}
        placeholder="Lainnya, ketik sendiri" aria-label="Jawaban lain" maxLength={80} />
      <button type="button" className="btn sm line" onClick={kirim} disabled={!t.trim()}>Tambah</button>
    </div>
  );
}

function IsianDasar({ q, j, kontak, ubah, lanjut, pembeli }: PropsIsian) {
  const v = j[q.kunci];
  const daftar = Array.isArray(v) ? (v as string[]) : [];

  switch (q.tipe) {
    case "kontak": {
      const obj = (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as Record<string, string>;
      return (
        <div>
          {kontak.map((k) => (
            <div key={k}>
              <label className="l" htmlFor={`f-${k}`}>{(pembeli ? LABEL_PEMBELI : LABEL_KONTAK)[k]}</label>
              <input id={`f-${k}`} type={k === "email" ? "email" : k === "wa" ? "tel" : "text"} autoComplete={k === "nama" ? "name" : k === "email" ? "email" : k === "wa" ? "tel" : "organization"}
                value={obj[k] ?? ""} onChange={(e) => ubah(q.kunci, { ...obj, [k]: e.target.value })} />
            </div>
          ))}
        </div>
      );
    }
    case "teks":
      return <input aria-labelledby="qh" type="text" value={typeof v === "string" ? v : ""} placeholder={q.syarat.petunjuk} onChange={(e) => ubah(q.kunci, e.target.value)} />;
    case "fee": {
      const f = (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as Record<string, string>;
      return (
        <div>
          <label className="row" style={{ gap: 10, fontWeight: 600, minHeight: 44 }}>
            <input type="checkbox" checked={Boolean(f.ada)} onChange={(e) => ubah(q.kunci, { ...f, ada: e.target.checked ? "1" : "" })} /> Commission Fee
          </label>
          {f.ada && (
            <input type="text" aria-label="Besaran fee" value={f.nilai ?? ""} maxLength={30} placeholder="Besaran, mis. 10% atau Rp 5 jt"
              onChange={(e) => ubah(q.kunci, { ...f, nilai: e.target.value })} style={{ marginTop: 8 }} />
          )}
        </div>
      );
    }
    case "catatan":
      return <textarea aria-labelledby="qh" rows={6} value={typeof v === "string" ? v : ""} placeholder={q.syarat.petunjuk} onChange={(e) => ubah(q.kunci, e.target.value)} />;
    case "pilihan":
      return (
        <div className="opts" role="radiogroup" aria-labelledby="qh">
          {q.opsi.map((o) => (
            <button key={o} type="button" role="radio" aria-checked={v === o} className={`opt${v === o ? " on" : ""}`} onClick={() => { ubah(q.kunci, o); lanjut(); }}>{o}</button>
          ))}
        </div>
      );
    case "multi":
      return (
        <>
          <div className="opts" role="group" aria-labelledby="qh">
            {q.opsi.map((o) => {
              const on = daftar.includes(o);
              return <button key={o} type="button" aria-pressed={on} className={`opt${on ? " on" : ""}`} onClick={() => ubah(q.kunci, on ? daftar.filter((x) => x !== o) : [...daftar, o])}>{o}</button>;
            })}
          </div>
          <p className="sub">Boleh pilih lebih dari satu.</p>
        </>
      );
    case "swipe":
      return <Swipe q={q} pilih={(x) => { ubah(q.kunci, x); setTimeout(lanjut, 250); }} nilai={typeof v === "string" ? v : undefined} />;
    case "urut": {
      const o = daftar.length ? daftar : q.opsi;
      const tukar = (a: number, b: number) => { if (b < 0 || b >= o.length) return; const n = [...o]; [n[a], n[b]] = [n[b], n[a]]; ubah(q.kunci, n); };
      return (
        <div className="rank">
          <ol>
            {o.map((x, k) => (
              <li key={x}><span className="n">{k + 1}</span><span className="sp">{x}</span>
                <button type="button" onClick={() => tukar(k, k - 1)} aria-label={`Naikkan ${x}`}>↑</button>
                <button type="button" onClick={() => tukar(k, k + 1)} aria-label={`Turunkan ${x}`}>↓</button>
              </li>
            ))}
          </ol>
        </div>
      );
    }
    case "skor":
      return (
        <div className="stars" role="radiogroup" aria-labelledby="qh">
          {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={v === n} aria-label={`${n} bintang`} className={Number(v) >= n ? "on" : ""} onClick={() => ubah(q.kunci, n)}>★</button>)}
        </div>
      );
    case "izin":
      return (
        <div>
          <p className="small">Saya setuju data ini dicatat dan dipakai Coach Dedy Dahlan untuk keperluan perkenalan bisnis, sesuai UU PDP. Saya bisa minta data dihapus kapan saja.</p>
          <label className="l">{pembeli ? "Yang saya izinkan" : "Yang boleh ditunjukkan ke calon kenalan"}</label>
          {q.opsi.map((o) => {
            const on = daftar.includes(o);
            return (
              <label key={o} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 40 }}>
                <input type="checkbox" checked={on} onChange={() => ubah(q.kunci, on ? daftar.filter((x) => x !== o) : [...daftar, o])} /> {o}
              </label>
            );
          })}
          <p className="sub">Centang minimal satu untuk menyetujui.</p>
        </div>
      );
  }
}

function Swipe({ q, pilih, nilai }: { q: Pertanyaan; pilih: (v: string) => void; nilai?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x0 = useRef<number | null>(null);
  const dx = useRef(0);
  const { kiri = q.opsi[0], kanan = q.opsi[1], tengah = q.opsi[2] } = q.syarat;
  const geser = (t: string) => { if (ref.current) ref.current.style.transform = t; };
  const ambil = (v: string) => {
    geser(v === kanan ? "translateX(120%) rotate(14deg)" : v === kiri ? "translateX(-120%) rotate(-14deg)" : "scale(.9)");
    pilih(v);
  };
  return (
    <>
      <div className="swipe">
        <div ref={ref} className="sw" aria-hidden="true"
          onPointerDown={(e) => { x0.current = e.clientX; dx.current = 0; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.style.transition = "none"; }}
          onPointerMove={(e) => { if (x0.current == null) return; dx.current = e.clientX - x0.current; geser(`translateX(${dx.current}px) rotate(${dx.current / 22}deg)`); }}
          onPointerUp={(e) => {
            e.currentTarget.style.transition = ""; x0.current = null;
            if (dx.current > 80) ambil(kanan); else if (dx.current < -80) ambil(kiri); else if (Math.abs(dx.current) < 6 && tengah) ambil(tengah); else geser("");
          }}>
          {nilai ?? `${tengah}?`}<small>geser kiri: {kiri} · kanan: {kanan}{tengah ? ` · ketuk: ${tengah}` : ""}</small>
        </div>
      </div>
      <div className="row" style={{ justifyContent: "space-between" }} role="radiogroup" aria-labelledby="qh">
        {[kiri, tengah, kanan].filter(Boolean).map((o, k) => (
          <button key={o} type="button" role="radio" aria-checked={nilai === o} className={`btn ${nilai === o ? "" : "gray"}`} onClick={() => ambil(o!)}>{k === 0 ? "← " : ""}{o}{k === 2 ? " →" : ""}</button>
        ))}
      </div>
    </>
  );
}
