"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { daftarPertanyaan, indeksDari, type Jawaban, type Posisi, type Pertanyaan } from "@/lib/form";
import { simpanOpsiProfil, tambahOpsi } from "@/lib/aksi-catat";
import { Isian, hapusTurunan } from "./form-isi";
import { PilihFile } from "./pilih-file";

/** Lengkapi profil dengan pilihan: satu pertanyaan per layar, sama seperti form isi sendiri. */
export function CatatOpsi({ profileId, nama, bank, aiAktif, balik }: { profileId: string; nama: string; bank: Pertanyaan[]; aiAktif: boolean; balik: boolean }) {
  const router = useRouter();
  const [j, setJ] = useState<Jawaban>({});
  const [pos, setPos] = useState<Posisi>({ kunci: null, geser: 0 });
  const [galat, setGalat] = useState("");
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
    setGalat("");
  };
  const lanjut = () => setPos({ kunci: q.kunci, geser: 1 });
  const kirim = () =>
    mulai(async () => {
      const r = await simpanOpsiProfil(profileId, j, balik);
      if (r.ok) router.push(r.ke);
      else setGalat(r.galat);
    });
  if (!q) return null;

  return (
    <div style={{ marginTop: 16 }}>
      <div className="prog" role="progressbar" aria-valuemin={1} aria-valuemax={Q.length} aria-valuenow={idx + 1} aria-label="Kemajuan isian">
        <i style={{ width: `${((idx + 1) / Q.length) * 100}%` }} />
      </div>
      <div className="qcard">
        <div className="sub">{nama} · {idx + 1} dari {Q.length}</div>
        <h2 id="qh">{q.teks}</h2>
        <Isian q={q} j={j} kontak={[]} ubah={ubah} lanjut={lanjut} tambah={(x, nilai, induk) => { void tambahOpsi(x.kunci, nilai, induk); }} />
        {q.tipe === "catatan" && (
          <div className="row">
            <PilihFile onIsi={(f) => ubah(q.kunci, [String(j[q.kunci] ?? ""), f.teks].filter(Boolean).join("\n\n"))} onGalat={setGalat} />
            <span className="sub">{aiAktif ? "Tempel atau upload catatan, AI yang memilah." : "AI belum aktif, catatan disimpan apa adanya."}</span>
          </div>
        )}
        <span className="sp" />
        {galat && <p role="alert" style={{ color: "var(--redt)", fontWeight: 600 }}>{galat}</p>}
        <div className="row">
          <button type="button" className="btn gray" onClick={() => setPos({ kunci: q.kunci, geser: -1 })} disabled={idx === 0 || sibuk}>Kembali</button>
          <span className="sp" />
          {akhir
            ? <button type="button" className="btn" onClick={kirim} disabled={sibuk}>{sibuk ? (j.c_catatan ? "AI merapikan…" : "Menyimpan…") : "Simpan"}</button>
            : <button type="button" className="btn" onClick={lanjut}>Lanjut</button>}
        </div>
      </div>
      {!akhir && <button type="button" className="btn sm line" style={{ marginTop: 10 }} onClick={kirim} disabled={sibuk}>Simpan sekarang</button>}
    </div>
  );
}
