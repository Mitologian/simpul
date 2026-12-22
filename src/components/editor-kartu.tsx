"use client";
import { useEffect, useRef, useState } from "react";
import { simpanIsiKartu, unggahFotoKartu } from "@/lib/kartu-aksi";
import { UKURAN, type Blok, type Dwi, type IsiKartu, type KartuLink } from "@/lib/kartu-dasar";

type Tab = "bni" | "non" | "web" | "bio";
const TAB: [Tab, string][] = [["bni", "Untuk BNI"], ["non", "Non BNI"], ["web", "Website"], ["bio", "Biogains"]];
const GAYA_LABEL: Record<string, string> = { bread: "Bread", cheese: "Cheese", meat: "Meat" };
const kosong = (): Dwi => ({ id: "", en: "" });
const kunciTab = (t: Tab) => (t === "non" ? "non" : "bni");

/** Kecilkan foto di browser: sisi terpanjang 1000 px, JPEG. Menghemat kuota tamu dan database. */
async function kecilkan(file: File): Promise<string> {
  const g = await createImageBitmap(file);
  const r = Math.min(1, 1000 / Math.max(g.width, g.height));
  const c = document.createElement("canvas");
  c.width = Math.round(g.width * r); c.height = Math.round(g.height * r);
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(g, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

function Teks({ label, v, ganti, en, area, maks = 120, petunjuk }: { label: string; v: Dwi; ganti: (v: Dwi) => void; en: boolean; area?: boolean; maks?: number; petunjuk?: string }) {
  const isi = (bhs: "id" | "en") => {
    const p = { value: v[bhs], maxLength: maks, placeholder: bhs === "id" ? petunjuk : undefined, onChange: (e: { target: { value: string } }) => ganti({ ...v, [bhs]: e.target.value }) };
    return area ? <textarea rows={Math.min(12, Math.max(3, v[bhs].split("\n").length + 1))} {...p} /> : <input type="text" {...p} />;
  };
  return (
    <>
      <label className="l">{label}{isi("id")}</label>
      {en && <label className="l kp-en">{label}, Inggris{isi("en")}</label>}
    </>
  );
}

export function EditorKartu({ awal }: { awal: IsiKartu }) {
  const [isi, setIsi] = useState(awal);
  const [tab, setTab] = useState<Tab>("bni");
  const [buka, setBuka] = useState(-1);
  const [bagian, setBagian] = useState(0);
  const [en, setEn] = useState(false);
  const [lihat, setLihat] = useState(false);
  const [ubahan, setUbahan] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [kabar, setKabar] = useState("");
  const bingkai = useRef<HTMLIFrameElement>(null);

  const ubah = (f: (d: IsiKartu) => void) => {
    setIsi((lama) => { const d = structuredClone(lama); f(d); return d; });
    setUbahan(true); setKabar("");
  };

  // Kirim isi yang belum disimpan ke pratinjau, juga saat pratinjau baru selesai dimuat.
  useEffect(() => {
    const kirim = () => bingkai.current?.contentWindow?.postMessage({ jenis: "kartu", isi, layar: tab, bagian: isi.bio[bagian].k }, location.origin);
    kirim();
    const siap = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.jenis === "kartu-siap") kirim(); };
    addEventListener("message", siap);
    return () => removeEventListener("message", siap);
  }, [isi, tab, bagian]);
  useEffect(() => {
    if (!ubahan) return;
    const tahan = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", tahan);
    return () => removeEventListener("beforeunload", tahan);
  }, [ubahan]);

  async function simpan() {
    setSibuk(true); setKabar("");
    try {
      const h = await simpanIsiKartu(isi);
      if (h.ok) { setIsi(h.isi); setUbahan(false); setKabar(h.pesan); } else setKabar(h.galat);
    } catch { setKabar("Belum tersimpan. Periksa koneksi, lalu coba lagi."); }
    setSibuk(false);
  }
  async function unggah(file: File | undefined, pasang: (d: IsiKartu, f: string) => void) {
    if (!file) return;
    setSibuk(true); setKabar("Mengunggah foto…");
    try {
      const h = await unggahFotoKartu(await kecilkan(file));
      if (h.ok) { ubah((d) => pasang(d, h.f)); setKabar("Foto siap. Tekan Simpan supaya tampil ke tamu."); } else setKabar(h.galat);
    } catch { setKabar("Foto tidak terbaca. Coba JPG atau PNG."); }
    setSibuk(false);
  }

  const j = kunciTab(tab);
  const daftar = (d: IsiKartu): KartuLink[] => (tab === "web" ? d.web : d[j].kartu);
  const kartu = tab === "bio" ? [] : daftar(isi);
  const tukar = (i: number, k: number) => { ubah((d) => { const l = daftar(d); [l[i], l[k]] = [l[k], l[i]]; }); setBuka(-1); };
  const ke = (t: Tab) => { setTab(t); setBuka(-1); };

  return (
    <div className="kp-tata">
      <div>
        <div className="seg2" role="group" aria-label="Bagian yang diubah">
          {TAB.map(([k, l]) => <button key={k} type="button" className={tab === k ? "on" : ""} aria-pressed={tab === k} onClick={() => ke(k)}>{l}</button>)}
        </div>
        <div className="kp-simpan">
          <button type="button" className="btn" disabled={sibuk || !ubahan} onClick={simpan}>{sibuk ? "Sebentar…" : "Simpan"}</button>
          <button type="button" className="btn gray kp-hp" onClick={() => setLihat(!lihat)}>{lihat ? "Ubah lagi" : "Lihat hasil"}</button>
          <span role="status">{kabar || (ubahan ? "Ada perubahan yang belum disimpan." : "")}</span>
        </div>
        <div className={lihat ? "kp-form sembunyi" : "kp-form"}>
          <label className="row small"><input type="checkbox" checked={en} onChange={(e) => setEn(e.target.checked)} /> Tampilkan isian bahasa Inggris</label>
          <p className="hint" style={{ marginTop: 4 }}>Kalau hanya bahasa Indonesia yang diubah, versi Inggrisnya diterjemahkan otomatis saat disimpan.</p>

          {(tab === "bni" || tab === "non") && (
            <div className="card">
              <Teks label="Sapaan sebelum nama tamu" v={isi[j].sapa} en={en} maks={60} ganti={(v) => ubah((d) => { d[j].sapa = v; })} />
              <Teks label="Kalimat di bawahnya" v={isi[j].sub} en={en} maks={160} petunjuk="Boleh kosong" ganti={(v) => ubah((d) => { d[j].sub = v; })} />
              {tab === "bni" && <Teks label="Jabatan di halaman depan" v={isi.peran} en={en} maks={80} ganti={(v) => ubah((d) => { d.peran = v; })} />}
            </div>
          )}

          {tab !== "bio" && (
            <>
              <h2 className="lab">{tab === "web" ? "Pilihan di tombol Website" : "Kartu, urut dari kiri"}</h2>
              <ul className="kp-daftar">
                {kartu.map((c, i) => (
                  <li key={i} className={c.on ? "" : "mati"}>
                    <div className="kp-baris">
                      <button type="button" className="kp-buka" aria-expanded={buka === i} onClick={() => setBuka(buka === i ? -1 : i)}>
                        <i style={{ backgroundImage: `url('${c.f}')` }} />
                        <span><b>{c.t.id || "Tanpa judul"}</b><small>{!c.on ? "Disembunyikan" : c.u === "biogains" ? "Halaman Biogains" : c.u === "profil" ? "Profil lengkap Coach" : c.u.replace(/^https?:\/\/(www\.)?/, "") || "Belum ada link, belum tampil"}</small></span>
                      </button>
                      <button type="button" className="kp-ur" disabled={!i} aria-label={`Naikkan ${c.t.id}`} onClick={() => tukar(i, i - 1)}>↑</button>
                      <button type="button" className="kp-ur" disabled={i === kartu.length - 1} aria-label={`Turunkan ${c.t.id}`} onClick={() => tukar(i, i + 1)}>↓</button>
                    </div>
                    {buka === i && (
                      <div className="kp-isi">
                        <label className="btn line sm kp-file">Ganti foto<input type="file" accept="image/*" onChange={(e) => { unggah(e.target.files?.[0], (d, f) => { const x = daftar(d)[i]; x.f = f; delete x.utuh; }); e.target.value = ""; }} /></label>
                        <Teks label="Judul" v={c.t} en={en} maks={80} ganti={(v) => ubah((d) => { daftar(d)[i].t = v; })} />
                        <Teks label="Keterangan" v={c.s} en={en} maks={120} ganti={(v) => ubah((d) => { daftar(d)[i].s = v; })} />
                        {c.u === "biogains" || c.u === "profil" ? <p className="hint" style={{ marginTop: 10 }}>Kartu ini selalu membuka halaman {c.u === "biogains" ? "Biogains" : "profil"}.</p>
                          : <label className="l">Link<input type="text" inputMode="url" value={c.u} maxLength={500} placeholder="contoh.com" onChange={(e) => { const v = e.target.value; ubah((d) => { daftar(d)[i].u = v; }); }} /></label>}
                        <div className="row" style={{ marginTop: 12 }}>
                          <button type="button" className="btn gray sm" onClick={() => ubah((d) => { daftar(d)[i].on = !c.on; })}>{c.on ? "Sembunyikan" : "Tampilkan"}</button>
                          {c.u !== "biogains" && c.u !== "profil" && <button type="button" className="btn gray sm" onClick={() => { ubah((d) => { daftar(d).splice(i, 1); }); setBuka(-1); }}>Hapus</button>}
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              {kartu.length < (tab === "web" ? 4 : 12) && <button type="button" className="btn line full" onClick={() => { ubah((d) => { daftar(d).push({ f: "/kartu/img/bisnis3.jpg", t: kosong(), s: kosong(), u: "", on: true }); }); setBuka(kartu.length); }}>Tambah {tab === "web" ? "website" : "kartu"}</button>}
            </>
          )}

          {tab === "bio" && (
            <>
              <label className="l">Halaman<select value={bagian} onChange={(e) => setBagian(Number(e.target.value))}>{isi.bio.map((b, i) => <option key={b.k} value={i}>{b.judul.id}</option>)}</select></label>
              <div className="card">
                <h2 className="lab" style={{ marginTop: 0 }}>Foto atas halaman ini</h2>
                <div className="kp-atas" style={{ backgroundImage: `url('${isi.bio[bagian].atas ?? "/kartu/img/hero.jpg"}')` }} />
                <p className="hint">Ukuran paling pas 1000 × 500 piksel (mendatar 2:1). Taruh wajah di tengah karena tepinya bisa terpotong di HP.</p>
                <div className="row" style={{ marginTop: 10 }}>
                  <label className="btn line sm kp-file">Ganti foto<input type="file" accept="image/*" onChange={(e) => { unggah(e.target.files?.[0], (d, f) => { d.bio[bagian].atas = f; }); e.target.value = ""; }} /></label>
                  {isi.bio[bagian].atas && <button type="button" className="btn gray sm" onClick={() => ubah((d) => { delete d.bio[bagian].atas; })}>Pakai foto bawaan</button>}
                </div>
              </div>
              {isi.bio[bagian].blok.map((b, i) => (
                <BlokEditor key={`${bagian}-${i}`} b={b} en={en} ganti={(f) => ubah((d) => f(d.bio[bagian].blok[i]))} unggah={(file, pasang) => unggah(file, (d, f) => pasang(d.bio[bagian].blok[i], f))} />
              ))}
            </>
          )}
        </div>
      </div>
      <div className={lihat ? "kp-lihat ada" : "kp-lihat"}>
        <iframe ref={bingkai} src="/hi?pratinjau=1" title="Pratinjau kartu nama" />
      </div>
    </div>
  );
}

type PropBlok = { b: Blok; en: boolean; ganti: (f: (b: Blok) => void) => void; unggah: (file: File | undefined, pasang: (b: Blok, f: string) => void) => void };

function BlokEditor({ b, en, ganti, unggah }: PropBlok) {
  const judul = [b.ukuran && GAYA_LABEL[UKURAN.find((u) => u === b.ukuran)!], b.judul.id].filter(Boolean).join(" · ");
  return (
    <details className="card kp-blok">
      <summary>{judul || "Data utama"}</summary>
      {b.judul.id && <Teks label="Judul bagian" v={b.judul} en={en} ganti={(v) => ganti((x) => { x.judul = v; })} />}
      {(b.j === "baris" || b.j === "nomor" || b.j === "huruf") && (
        <>
          {b.isi.map((r, i) => (
            <div key={i} className="kp-pasang">
              <Teks label={b.j === "baris" ? "Label" : "Judul"} v={r.a} en={en} ganti={(v) => ganti((x) => { if ("isi" in x) x.isi[i].a = v; })} />
              <Teks label="Isi" area v={r.b} en={en} maks={1200} ganti={(v) => ganti((x) => { if ("isi" in x) x.isi[i].b = v; })} />
              {b.j !== "huruf" && <button type="button" className="btn gray sm" onClick={() => ganti((x) => { if ("isi" in x) x.isi.splice(i, 1); })}>Hapus {r.a.id || "baris ini"}</button>}
            </div>
          ))}
          {b.j !== "huruf" && b.isi.length < 30 && <button type="button" className="btn line sm" onClick={() => ganti((x) => { if ("isi" in x) x.isi.push({ a: kosong(), b: kosong() }); })}>Tambah baris</button>}
        </>
      )}
      {b.j === "daftar" && <Teks label="Satu baris satu butir" area v={b.teks} en={en} maks={3000} ganti={(v) => ganti((x) => { if (x.j === "daftar") x.teks = v; })} />}
      {b.j === "pesan" && <Teks label="Pesan, pisahkan dengan satu baris kosong" area v={b.teks} en={en} maks={4000} ganti={(v) => ganti((x) => { if (x.j === "pesan") x.teks = v; })} />}
      {b.j === "video" && (
        <>
          <label className="l">Link video<input type="text" inputMode="url" value={b.u} maxLength={500} onChange={(e) => { const v = e.target.value; ganti((x) => { if (x.j === "video") x.u = v; }); }} /></label>
          <label className="btn line sm kp-file">Ganti foto<input type="file" accept="image/*" onChange={(e) => { unggah(e.target.files?.[0], (x, f) => { if (x.j === "video") x.f = f; }); e.target.value = ""; }} /></label>
        </>
      )}
      {b.j === "foto" && (
        <div className="kp-foto">
          {b.foto.map((f, i) => <div key={f + i} style={{ backgroundImage: `url('${f}')` }}><button type="button" aria-label={`Hapus foto ${i + 1}`} onClick={() => ganti((x) => { if (x.j === "foto") x.foto.splice(i, 1); })}>×</button></div>)}
          {b.foto.length < 12 && <label className="kp-file">Tambah<input type="file" accept="image/*" onChange={(e) => { unggah(e.target.files?.[0], (x, f) => { if (x.j === "foto") x.foto.push(f); }); e.target.value = ""; }} /></label>}
        </div>
      )}
    </details>
  );
}
