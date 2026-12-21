/** Tingkat rujukan (Networking Like a Pro): 1 nama saja sampai 5 dikenalkan langsung. Murni. */
export const TINGKAT_RUJUKAN = ["Nama saja", "Plus materi", "Plus testimoni", "Dia atur pertemuan", "Dia kenalkan langsung"];

export type RujukanMasuk = { profileId: string; nama: string; bisnis: string; tingkat: number | null; status: string; tanggal: string };

/** Champion: orang yang paling sering dan paling hangat memberi rujukan ke Coach. */
export function champion(r: RujukanMasuk[], n = 5) {
  const m = new Map<string, { profileId: string; nama: string; bisnis: string; jumlah: number; jadi: number; nilaiTingkat: number; terakhir: string }>();
  for (const x of r) {
    const c = m.get(x.profileId) ?? { profileId: x.profileId, nama: x.nama, bisnis: x.bisnis, jumlah: 0, jadi: 0, nilaiTingkat: 0, terakhir: x.tanggal };
    c.jumlah++;
    if (x.status === "jadi") c.jadi++;
    // Tingkat belum diisi dihitung 2 (biasanya nama plus sedikit cerita).
    c.nilaiTingkat += x.tingkat ?? 2;
    if (x.tanggal > c.terakhir) c.terakhir = x.tanggal;
    m.set(x.profileId, c);
  }
  return [...m.values()].map((c) => ({ ...c, skor: c.nilaiTingkat + c.jadi * 3 })).sort((a, b) => b.skor - a.skor || b.terakhir.localeCompare(a.terakhir)).slice(0, n);
}

/** Tanggal (YYYY-MM-DD) digeser n hari. */
export function geserHari(tgl: string, n: number) {
  const d = new Date(`${tgl}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
