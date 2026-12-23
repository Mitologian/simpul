/** Penanda "baru sejak terakhir dibuka" untuk tab di halaman Simpul. Tanpa server, supaya bisa diuji. */
export const TAB_DILIHAT = ["coach", "network", "pembeli"] as const;
export type TabDilihat = (typeof TAB_DILIHAT)[number];
export type JumlahBaru = Record<TabDilihat, number>;
/** terakhir = kapan tab terakhir dibuka. sebelum = kunjungan sebelumnya, dasar label Baru selama tab masih dipakai. */
export type Dilihat = Partial<Record<TabDilihat, { terakhir: string; sebelum: string }>>;

/** Selama ini sesudah dibuka, label Baru tetap tampil supaya tidak hilang saat Coach mengerjakan kartu lain. */
export const SATU_KUNJUNGAN = 30 * 60_000;
const BELUM_PERNAH = 24 * 3600_000;

/** Lencana di menu menghitung kartu yang dibuat setelah waktu ini. */
export function batasLencana(d: Dilihat, tab: TabDilihat, kini: Date): Date {
  return new Date(d[tab]?.terakhir ?? kini.getTime() - BELUM_PERNAH);
}

/** Kartu di dalam tab diberi label Baru kalau dibuat setelah waktu ini. */
export function batasLabel(d: Dilihat, tab: TabDilihat, kini: Date): Date {
  const x = d[tab];
  if (!x) return batasLencana(d, tab, kini);
  return new Date(kini.getTime() - Date.parse(x.terakhir) > SATU_KUNJUNGAN ? x.terakhir : x.sebelum);
}

export function tandai(d: Dilihat, tab: TabDilihat, kini: Date): Dilihat {
  return { ...d, [tab]: { terakhir: kini.toISOString(), sebelum: batasLabel(d, tab, kini).toISOString() } };
}
