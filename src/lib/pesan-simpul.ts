/** Kalimat perkenalan per pihak. Fungsi murni, tanpa AI, tanpa kutipan catatan 121. */
type Pihak = { bisnis: string; industri: string | null; subIndustri: string | null };
const bidang = (p: Pihak) => { const b = p.subIndustri || p.industri; return b ? ` (${b})` : ""; };

/** Alasan yang dibaca satu pihak, dari sudut pandangnya: a = penyedia, b = yang butuh. */
export function alasanUntuk(sisi: "a" | "b", jalur: string, a: Pihak, b: Pihak): string {
  const lain = sisi === "a" ? b : a;
  const nama = `${lain.bisnis}${bidang(lain)}`;
  if (jalur === "mitra_searah") return `${nama} melayani pembeli yang mirip dengan pembeli Anda tanpa bersaing, jadi bisa saling merujuk.`;
  if (jalur === "kebutuhan") return sisi === "a" ? `${nama} sedang membutuhkan layanan di bidang Anda.` : `${nama} melayani kebutuhan yang Anda sampaikan.`;
  if (jalur === "pembuka_pintu") return sisi === "a"
    ? `${nama} dekat dengan orang-orang yang ingin Anda temui.`
    : `${nama} ingin bertemu orang-orang di lingkungan yang Anda kenal, dan bisa saling membantu.`;
  if (jalur === "influencer") return sisi === "a"
    ? `${nama} sering ikut menentukan vendor di proyek kliennya, jadi bisa membuka jalan ke proyek baru untuk Anda.`
    : `${nama} bisa jadi pilihan vendor untuk proyek klien Anda.`;
  if (jalur === "sinyal_beli") return sisi === "a"
    ? `${nama} sedang punya rencana yang dekat dengan layanan Anda.`
    : `${nama} biasa membantu bisnis yang sedang punya rencana seperti Anda.`;
  return sisi === "a" ? `${nama} termasuk tipe pembeli yang Anda cari.` : `${nama} bisa membantu kebutuhan bisnis Anda.`;
}

export function drafKenalan(sisi: "a" | "b", nama: string, lain: string, bisnisLain: string, alasan: string, url: string) {
  return `Halo ${nama}, saya terpikir mengenalkan Anda dengan ${lain} dari ${bisnisLain}. ${alasan}\n\n${sisi === "a" ? `${lain} sudah tertarik. ` : ""}Kalau berkenan, lihat profil singkatnya lalu geser kanan kalau tertarik, geser kiri untuk melewati:\n${url}\n\nSalam, Dedy`;
}
