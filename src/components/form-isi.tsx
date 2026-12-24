"use client";
import { useRef, useState, useTransition } from "react";
import { LABEL_KONTAK, bisaTambah, daftarPertanyaan, indeksDari, type Jawaban, type Posisi, type Pertanyaan } from "@/lib/form";
import { jugaMitra } from "@/lib/rapikan-dasar";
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
    if (!j.izin || (Array.isArray(j.izin) && !j.izin.length)) { setGalat(["Centang dulu untuk menyimpan"]); return; }
    mulai(async () => {
      // Sinyal putus: jawaban tetap di layar, tinggal tekan Simpan lagi.
      const r = await (mode === "pembeli-coach" ? simpanPembeliCoach(j) : mode === "pembeli" ? simpanIsianPembeli(token, j) : simpanIsian(token, j))
        .catch(() => ({ ok: false as const, galat: ["Belum tersimpan, koneksinya terputus. Jawaban Anda masih ada, tekan Simpan sekali lagi."] }));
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
        {q.syarat.keterangan && <p className="sub" style={{ marginTop: 0 }}>{q.syarat.keterangan}</p>}
        <Isian q={q} j={j} kontak={kontak} ubah={ubah} lanjut={lanjut} pembeli={Boolean(mode)} />
        <IngatkanMitra q={q} j={j} />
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

/** Pilihan yang sama dengan jawaban mitra: pastikan memang dibeli, bukan mitra. */
function IngatkanMitra({ q, j }: { q: Pertanyaan; j: Jawaban }) {
  const teks = (k: string) => (Array.isArray(j[k]) ? (j[k] as string[]) : []);
  const sama = q.syarat.bedaDari ? teks(q.kunci).filter((x) => jugaMitra(x, teks(q.syarat.bedaDari!))) : [];
  // Bidangnya sendiri: sering terpilih karena dikira pertanyaan tentang usahanya.
  const sendiri = q.syarat.bedaDari && typeof j.sub === "string" ? teks(q.kunci).filter((x) => jugaMitra(x, [String(j.sub)])) : [];
  if (sendiri.length) return <p role="status" className="ingat"><b>{sendiri.join(", ")}</b> sepertinya bidang Anda sendiri. Pertanyaan ini tentang yang Anda beli dari bisnis lain.</p>;
  if (!sama.length) return null;
  return <p role="status" className="ingat">Anda juga memilih <b>{sama.join(", ")}</b> sebagai mitra. Biarkan terpilih hanya kalau Anda juga membayar mereka.</p>;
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
  if (q.syarat.regionDulu) return <IsianChapter {...props} />;
  if (!bisaTambah(q)) return <IsianDasar {...props} />;
  const v = j[q.kunci];
  const daftar = Array.isArray(v) ? (v as string[]) : typeof v === "string" && v ? [v] : [];
  const lain = daftar.filter((x) => !q.opsi.includes(x));
  // Mitra dan bidangnya sendiri tidak ditawarkan sebagai vendor. Kalau memang dibayar juga, bisa diketik sendiri.
  const bukanVendor = q.syarat.bedaDari ? [...([] as string[]).concat((j[q.syarat.bedaDari] as string | string[]) ?? []), ...(typeof j.sub === "string" && j.sub ? [j.sub] : [])] : [];
  const opsi = q.opsi.filter((x) => daftar.includes(x) || !jugaMitra(x, bukanVendor));
  const induk = q.syarat.opsiDari ? (([] as string[]).concat((j[q.syarat.opsiDari] as string | string[]) ?? [])[0]) : undefined;
  return (
    <>
      <IsianDasar {...props} q={{ ...q, opsi: [...opsi, ...lain] }} />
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

/** Chapter BNI: pilih region dulu (bawaan Jakarta Barat), pilihan chapter di region itu muncul di bawahnya. */
function IsianChapter({ q, j, ubah }: PropsIsian) {
  const peta = q.syarat.peta ?? {};
  const regions = Object.keys(peta).sort();
  const bawaan = regions.includes("Jakarta Barat") ? "Jakarta Barat" : regions[0] ?? "";
  const region = typeof j.region === "string" && j.region ? j.region : bawaan;
  const v = typeof j[q.kunci] === "string" ? (j[q.kunci] as string) : "";
  const opsi = peta[region] ?? [];
  const lain = v && !opsi.includes(v) ? [v] : [];
  const pilih = (c: string) => { ubah("region", region); ubah(q.kunci, c); };
  return (
    <div>
      <label className="l" htmlFor="f-region">Region</label>
      <select id="f-region" value={region} onChange={(e) => { ubah("region", e.target.value); ubah(q.kunci, ""); }}>
        {regions.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      <label className="l" style={{ marginTop: 12 }}>Chapter</label>
      <div className="opts" role="radiogroup" aria-label="Chapter">
        {[...opsi, ...lain].map((o) => (
          <button key={o} type="button" role="radio" aria-checked={v === o} className={`opt${v === o ? " on" : ""}`} onClick={() => pilih(o)}>{o}</button>
        ))}
      </div>
      <div style={{ marginTop: 12 }}><Lainnya onTambah={pilih} /></div>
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
        <label style={{ display: "flex", gap: 12, alignItems: "flex-start", minHeight: 44 }}>
          <input type="checkbox" checked={Boolean(v)} onChange={(e) => ubah(q.kunci, e.target.checked)} style={{ marginTop: 3 }} />
          <span>Saya setuju informasi ini digunakan untuk proses pencarian referral bisnis yang cocok.</span>
        </label>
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
