"use client";
import { useState } from "react";
import { kirimPesan, simpanFile121 } from "@/lib/chat";
import { TombolKirim } from "./kirim";
import { PilihFile } from "./pilih-file";
import { Ikon } from "./ikon";
import type { IsiFile } from "@/lib/baca-file";

/** Kotak tanya asisten, bisa melampirkan file (dibaca di browser, dikirim sebagai teks). */
export function FormTanya() {
  const [file, setFile] = useState<IsiFile | null>(null);
  const [galat, setGalat] = useState("");
  return (
    <form
      action={async (f) => { await kirimPesan(f); setFile(null); }}
      className="tanya"
    >
      {file && <button type="submit" formAction={async (f) => { await simpanFile121(f); setFile(null); }} className="btn sm line" style={{ justifySelf: "start" }}>Simpan sebagai 121</button>}
      {(file || galat) && (
        <div className="lamp" role={galat ? "alert" : undefined}>
          {file ? (
            <>
              <span>Lampiran: <b>{file.nama}</b>{file.terpotong ? " (hanya 60.000 huruf pertama)" : ""}</span>
              <button type="button" className="x" aria-label="Hapus lampiran" onClick={() => setFile(null)}>×</button>
              <input type="hidden" name="lampiranNama" value={file.nama} />
              <input type="hidden" name="lampiranTeks" value={file.teks} />
            </>
          ) : <span className="err">{galat}</span>}
        </div>
      )}
      <div className="inbar">
        <PilihFile className="ib" label="Lampirkan file" ikon={<Ikon n="clip" />} onIsi={(f) => { setGalat(""); setFile(f); }} onGalat={(g) => { setFile(null); setGalat(g); }} />
        <input type="text" name="isi" placeholder={file ? "Apa yang perlu dicek dari file ini? (boleh kosong)" : "Tanya atau perintah…"} aria-label="Tanya asisten" autoComplete="off" required={!file} />
        <button type="button" className="ib" aria-label="Tanya dengan suara" onClick={() => window.dispatchEvent(new Event("simpul:bicara"))}><Ikon n="mic" /></button>
        <TombolKirim />
      </div>
    </form>
  );
}
