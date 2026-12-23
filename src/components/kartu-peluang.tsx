import Link from "next/link";
import type { schema as s } from "@/db";
import { simpanPenjelasan, ubahStatusPeluang } from "@/lib/aksi-peluang";
import { tambahJadwal } from "@/lib/aksi";
import { depan, hariIni, jadwal as fmtJadwal, tgl, waUrl } from "@/lib/format";
import { JENIS_PELUANG, type JenisPeluang } from "@/lib/peluang-dasar";
import { ALASAN_LEWATI, ALASAN_LOSS, LABEL_PELUANG, langkahPeluang, tahapPeluang, type Kabar } from "@/lib/tahap-peluang";
import { FormHasil } from "./form-hasil";
import { Tawarkan } from "./tawarkan";

/** Alasan sebagai tombol: sekali tekan langsung tersimpan. */
function Lewati({ id }: { id: string }) {
  return (
    <details className="lw">
      <summary className="btn sm gray">Lewati</summary>
      <form action={ubahStatusPeluang.bind(null, id, "dilewati")} className="lwf">
        <span className="sub" style={{ flexBasis: "100%" }}>Kenapa dilewati? Pilih satu, kartu langsung masuk Arsip dan bisa dikembalikan.</span>
        {ALASAN_LEWATI.map((a) => <button key={a} name="alasan" value={a}>{a}</button>)}
        <button name="alasan" value="">Tanpa alasan</button>
      </form>
    </details>
  );
}

export function KartuPeluang({ x, p, kabar = {}, tanpaNama, baru }: { x: typeof s.peluang.$inferSelect; p: typeof s.profiles.$inferSelect; kabar?: Kabar; tanpaNama?: boolean; baru?: boolean }) {
  const t = tahapPeluang(x);
  const l = langkahPeluang(kabar);
  const wa = p.wa ? waUrl(p.wa, `Halo ${depan(p.nama)}, apa kabar? Saya ingin ajak ngobrol 121, sekitar 30 menit. Minggu ini atau minggu depan, kapan waktu yang pas?`) : null;
  const idf = `jp-${x.id}`;
  return (
    <div className="card">
      {!tanpaNama && <><Link href={`/network/${p.id}`} prefetch={false} style={{ color: "inherit" }}><b style={{ fontSize: 15 }}>{p.nama}</b></Link><span className="sub"> · {p.bisnis}</span></>}
      <div style={{ marginTop: tanpaNama ? 0 : 4 }}><b>{x.produk}</b></div>
      <p className="sub" style={{ marginTop: 3 }}>{x.alasan}</p>
      {x.langkah && t === "baru" && <p style={{ marginTop: 6, fontSize: 14 }}>Saran langkah: {x.langkah}</p>}
      <div className="row" style={{ marginTop: 7, gap: 5 }}>
        {baru && <span className="tag baru">Baru</span>}<span className="tag">skor {x.skor}</span><span className="tag n">{JENIS_PELUANG[x.jenis as JenisPeluang] ?? x.jenis}</span>
        {t !== "baru" && t !== "ditawarkan" && <span className={`tag ${t === "berhasil" ? "g" : "y"}`}>{LABEL_PELUANG[t]}{x.catatan ? `: ${x.catatan}` : ""}</span>}
      </div>

      {t === "baru" && <div className="row" style={{ marginTop: 12, gap: 6 }}><Tawarkan id={x.id} wa={wa} /><Lewati id={x.id} /></div>}

      {t === "ditawarkan" && <>
        <p className="langkah">
          {l === "terjadwal" && <>121 dijadwalkan {fmtJadwal(kabar.jadwal!)}</>}
          {l === "catat" && <>121 {fmtJadwal(kabar.terlewat!)} sudah lewat, belum dicatat</>}
          {l === "putuskan" && <>Terakhir ngobrol {tgl(kabar.sesi!.tanggal)}{kabar.sesi!.inti ? `: ${kabar.sesi!.inti}` : ""}</>}
          {l === "jadwalkan" && <>Ditawarkan {tgl(x.updatedAt)}. Belum ada jadwal 121.</>}
        </p>
        <div className="row" style={{ marginTop: 10, gap: 6 }}>
          {l === "catat" && <Link className="btn sm" prefetch={false} href={`/network/${p.id}/sesi`}>Catat 121</Link>}
          {(l === "jadwalkan" || l === "putuskan") && (
            <details className="lw">
              <summary className={`btn sm${l === "putuskan" ? " line" : ""}`}>{l === "putuskan" ? "Jadwalkan 121 lagi" : "Jadwalkan 121"}</summary>
              <form action={tambahJadwal} style={{ marginTop: 8 }}>
                <input type="hidden" name="profileId" value={p.id} />
                <input type="hidden" name="agenda" value={x.produk} />
                <div className="row" style={{ flexWrap: "nowrap" }}>
                  <div className="sp"><label className="l" htmlFor={`${idf}-t`}>Tanggal</label><input id={`${idf}-t`} type="date" name="tanggal" min={hariIni()} required /></div>
                  <div className="sp"><label className="l" htmlFor={`${idf}-j`}>Jam</label><input id={`${idf}-j`} type="time" name="jam" defaultValue="10:00" /></div>
                </div>
                <label className="l" htmlFor={`${idf}-p`}>Tempat</label><input id={`${idf}-p`} type="text" name="tempat" placeholder="Zoom, kafe, kantor…" />
                <button className="btn sm" style={{ marginTop: 10 }}>Simpan jadwal</button>
              </form>
            </details>
          )}
          {l === "terjadwal" && <Link className="btn sm line" prefetch={false} href={`/network/${p.id}/bekal`}>Bekal 121</Link>}
          {wa && l !== "catat" && <a className="btn sm wa" target="_blank" rel="noopener" href={l === "jadwalkan" ? wa : waUrl(p.wa, `Halo ${depan(p.nama)}, `)}>WhatsApp</a>}
          {!wa && <Link className="btn sm line" prefetch={false} href={`/network/${p.id}/ubah`}>Isi nomor WhatsApp</Link>}
        </div>
        <div className="row hasil">
          <span className="sub">Hasilnya:</span>
          <FormHasil id={`d-${x.id}`} label="Deal" simpan="Simpan Deal" garis langkah={3} contoh="Mis. workshop 30 orang bulan Februari" action={ubahStatusPeluang.bind(null, x.id, "berhasil")} />
          <FormHasil id={`g-${x.id}`} label="Loss" simpan="Simpan Loss" alasan={ALASAN_LOSS} langkah={30} contoh="Mis. anggaran sudah dipakai, minta dihubungi lagi Maret" action={ubahStatusPeluang.bind(null, x.id, "gagal")} />
        </div>
      </>}

      {x.penjelasan && <p style={{ marginTop: 8, fontSize: 14, whiteSpace: "pre-line" }}>{x.penjelasan}</p>}
      {t !== "baru" && t !== "ditawarkan" && <div className="row" style={{ marginTop: 12, gap: 6 }}><form action={ubahStatusPeluang.bind(null, x.id, t === "dilewati" ? "baru" : "ditawarkan")}><button className="btn sm line">Kembalikan</button></form>{t !== "dilewati" && <FormHasil id={`u-${x.id}`} label={x.penjelasan ? "Ubah penjelasan" : "Tambah penjelasan"} simpan="Simpan" isi={x.penjelasan} contoh="Ceritakan singkat bagaimana hasilnya" action={simpanPenjelasan.bind(null, x.id)} />}</div>}
    </div>
  );
}
