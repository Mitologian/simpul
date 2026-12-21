"use client";
import { useState } from "react";
import { cariChapter, labelChapter, type DaftarBni } from "@/lib/bni";

/** Centang Member BNI, Chapter dengan awalan BNI, Region otomatis dari chapter yang dikenal. */
export function IsianBni({ daftar, awal }: { daftar: DaftarBni; awal?: { bni?: boolean; chapter?: string; region?: string } }) {
  const [bni, setBni] = useState(Boolean(awal?.bni));
  const [chapter, setChapter] = useState(awal?.chapter ?? "");
  const [region, setRegion] = useState(awal?.region ?? "");
  const [lain, setLain] = useState(Boolean(awal?.region) && !daftar.region.includes(awal?.region ?? ""));
  const kenal = cariChapter(daftar, chapter);
  const ubahChapter = (v: string) => {
    setChapter(v);
    const k = cariChapter(daftar, v);
    if (k?.[1]) { setRegion(k[1]); setLain(!daftar.region.includes(k[1])); }
  };
  return (
    <>
      <label className="row small" style={{ marginTop: 12 }}><input type="checkbox" name="bni" value="1" checked={bni} onChange={(e) => setBni(e.target.checked)} /> Member BNI</label>
      {bni && (
        <>
          <div className="dua-kolom">
            <div>
              <label className="l" htmlFor="b-chapter">Chapter</label>
              <div className="awalan"><span>BNI</span>
                <input id="b-chapter" name="chapter" type="text" list="dl-chap" autoComplete="off" value={chapter} onChange={(e) => ubahChapter(e.target.value)} placeholder="Multiply" maxLength={60} />
              </div>
              <datalist id="dl-chap">{Object.keys(daftar.chapter).sort().map((c) => <option key={c} value={c} />)}</datalist>
            </div>
            <div>
              <label className="l" htmlFor="b-region">Region</label>
              {lain ? (
                <input id="b-region" name="region" type="text" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Region baru" maxLength={60} autoFocus />
              ) : (
                <select id="b-region" name="region" value={region} onChange={(e) => { if (e.target.value === "__lain") { setLain(true); setRegion(""); } else setRegion(e.target.value); }}>
                  <option value="">Pilih region…</option>
                  {daftar.region.map((r) => <option key={r} value={r}>{r}</option>)}
                  <option value="__lain">Lainnya, ketik sendiri…</option>
                </select>
              )}
            </div>
          </div>
          {chapter.trim() && (
            <p className="sub" style={{ marginTop: 6 }}>
              Tersimpan sebagai: <b>{labelChapter(kenal?.[0] ?? chapter, region)}</b>{!kenal ? " · chapter baru, masuk daftar" : ""}
            </p>
          )}
        </>
      )}
    </>
  );
}
