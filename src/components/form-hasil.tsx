import { hariIni } from "@/lib/format";
import { geserHari } from "@/lib/rujukan";

/** Tutup peluang atau perkenalan: alasan, penjelasan bebas, dan langkah berikutnya. Semua boleh kosong. */
export function FormHasil({ id, action, label, simpan, alasan, contoh, langkah, garis, isi }: {
  id: string; action: (f: FormData) => void | Promise<void>; label: string; simpan: string; alasan?: string[]; contoh: string;
  /** Jumlah hari bawaan untuk pengingat langkah berikutnya. Kosong = tanpa isian langkah. */
  langkah?: number; garis?: boolean; isi?: string | null;
}) {
  return (
    <details className="lw">
      <summary className={`btn sm ${garis ? "line" : "gray"}`}>{label}</summary>
      <form action={action} style={{ marginTop: 4 }}>
        {alasan && <>
          <label className="l" htmlFor={`${id}-a`}>Alasan (opsional)</label>
          <select id={`${id}-a`} name="alasan" defaultValue=""><option value="">Pilih kalau ada yang pas</option>{alasan.map((a) => <option key={a}>{a}</option>)}</select>
        </>}
        <label className="l" htmlFor={`${id}-p`}>Penjelasan (opsional)</label>
        <textarea id={`${id}-p`} name="penjelasan" rows={3} maxLength={2000} placeholder={contoh} defaultValue={isi ?? ""} />
        {langkah !== undefined && <>
          <label className="l" htmlFor={`${id}-l`}>Langkah berikutnya (opsional)</label>
          <input id={`${id}-l`} type="text" name="langkah" maxLength={300} placeholder="Mis. kirim kontrak, hubungi lagi" />
          <label className="l" htmlFor={`${id}-b`}>Ingatkan tanggal</label>
          <input id={`${id}-b`} type="date" name="batas" defaultValue={geserHari(hariIni(), langkah)} />
        </>}
        <button className="btn sm" style={{ marginTop: 12 }}>{simpan}</button>
      </form>
    </details>
  );
}
