/**
 * Kamus konsep bisnis untuk pencocokan. Teks bebas dibaca menjadi jenis layanan dan segmen pembeli,
 * supaya dua orang tidak dianggap cocok hanya karena menulis kata yang sama ("perusahaan", "jasa", "tim").
 */
export const LAYANAN: Record<string, { nama: string; pola: RegExp }> = {
  desain_interior: { nama: "desain interior", pola: /desain(er)? interior|interior design|\binterior\b/i },
  arsitek: { nama: "arsitek", pola: /arsitek/i },
  kontraktor: { nama: "kontraktor", pola: /kontraktor|renovasi|fit.?out|konstruksi|jasa bangun/i },
  pencahayaan: { nama: "pencahayaan", pola: /pencahayaan|\blampu\b|lighting/i },
  furnitur: { nama: "furnitur", pola: /furnitur|furniture|\bmebel\b/i },
  agen_properti: { nama: "agen properti", pola: /agen properti|broker properti|property agent|\brealtor\b/i },
  training: { nama: "training", pola: /\btraining\b|pelatihan|\btrainer\b/i },
  coaching: { nama: "coaching", pola: /\bcoach(ing)?\b/i },
  rekrutmen: { nama: "rekrutmen", pola: /rekrut|recruit|headhunt|outsourc|penyedia tenaga kerja/i },
  software_hr: { nama: "software HR", pola: /software hr|hris|payroll|absensi/i },
  konsultan_sdm: { nama: "konsultan SDM", pola: /konsultan (sdm|hr)|hr consult/i },
  konsultan_bisnis: { nama: "konsultan bisnis", pola: /konsultan (bisnis|manajemen)|business consult|management consult/i },
  katering: { nama: "katering", pola: /kate?ring|catering/i },
  supplier_bahan: { nama: "supplier bahan makanan", pola: /supplier bahan|bahan (baku )?(makanan|kue|roti)|food supplier/i },
  peralatan_dapur: { nama: "peralatan dapur", pola: /peralatan dapur|kitchen equipment/i },
  agensi_digital: { nama: "agensi digital", pola: /agensi digital|digital (agency|marketing)|iklan (digital|online|berbayar)|\bseo\b|media sosial|social media/i },
  desain_grafis: { nama: "desain grafis", pola: /desain grafis|graphic design|\bbranding\b/i },
  video: { nama: "produksi video", pola: /produksi video|videografi|fotografi|fotografer|dokumentasi acara/i },
  pr: { nama: "PR", pola: /public relation|\bhumas\b|\bPR\b/ },
  eo: { nama: "event organizer", pola: /event organi[sz]er|\beo\b|\boutbound\b|\bgathering\b/i },
  merchandise: { nama: "merchandise", pola: /merchandise|souvenir|suvenir|hampers|corporate gift/i },
  hotel: { nama: "hotel dan venue", pola: /\bhotel\b|\bvenue\b|\bresort\b|\bvilla\b/i },
  travel: { nama: "travel", pola: /\btravel\b|\btour\b|biro perjalanan/i },
  notaris: { nama: "notaris", pola: /notaris|ppat/i },
  akuntan: { nama: "akuntan", pola: /akuntan|akuntansi|accounting|pembukuan/i },
  pajak: { nama: "konsultan pajak", pola: /\bpajak\b|\btax\b/i },
  asuransi: { nama: "asuransi", pola: /asuransi|insurance/i },
  legal: { nama: "jasa hukum", pola: /\blawyer\b|pengacara|advokat|\blegal\b|jasa hukum|konsultan hukum/i },
  pembiayaan: { nama: "pembiayaan", pola: /pembiayaan|\bkpr\b|pinjaman|\bkredit usaha\b|\bleasing\b/i },
  software: { nama: "software", pola: /software house|\bsaas\b|\bsoftware\b(?! hr)|aplikasi (mobile|web)|\berp\b|pembuatan (aplikasi|website)/i },
  it_support: { nama: "IT support", pola: /it support|jaringan komputer|\bcctv\b|keamanan siber|cyber/i },
  logistik: { nama: "logistik", pola: /logisti[kc]|ekspedisi|freight|last mile|\bkurir\b|pergudangan|\bgudang\b|forwarder/i },
  percetakan: { nama: "percetakan", pola: /percetakan|\bprinting\b|\bcetak\b/i },
  kemasan: { nama: "kemasan", pola: /kemasan|packaging|paper ?bag/i },
};

/** Segmen pembeli yang cukup khusus untuk dibandingkan. "Perusahaan" atau "pemilik usaha" sengaja tidak ada. */
export const SEGMEN: Record<string, { nama: string; pola: RegExp }> = {
  fnb: { nama: "F&B", pola: /\bf ?& ?b\b|\bfnb\b|restoran|\bresto\b|\bkafe\b|\bcafe\b|kedai|kuliner|rumah makan|\bbakery\b|coffee ?shop/i },
  hotel: { nama: "hotel", pola: /\bhotel|\bresort\b|\bvilla\b|perhotelan|hospitality/i },
  properti: { nama: "properti", pola: /developer|pengembang|properti|property|\bruko\b|perumahan|apartemen/i },
  manufaktur: { nama: "manufaktur", pola: /manufaktur|pabrik|manufacturing/i },
  ritel: { nama: "ritel", pola: /\britel\b|\bretail\b|\btoko\b|minimarket|supermarket/i },
  korporat_jasa: { nama: "korporat jasa", pola: /korporat jasa/i },
  kesehatan: { nama: "kesehatan", pola: /kesehatan|rumah sakit|\bklinik\b|apotek|\bdokter\b|\balkes\b/i },
  pendidikan: { nama: "pendidikan", pola: /pendidikan|sekolah|kampus|universitas|bimbel|\bkursus\b/i },
  pemerintah: { nama: "pemerintah", pola: /pemerintah|kementerian|\bbumn\b|\bbumd\b|\bdinas\b|pemda/i },
  hrd: { nama: "HRD", pola: /\bhrd\b|\bhr\b(?! (tech|software))|human resource|human capital|direktur hr/i },
  procurement: { nama: "procurement", pola: /procurement|\bpurchasing\b|bagian pengadaan/i },
  kontraktor: { nama: "kontraktor", pola: /kontraktor/i },
  arsitek: { nama: "arsitek dan desainer interior", pola: /arsitek|desain(er)? interior|interior designer/i },
  investor: { nama: "investor", pola: /\binvestor|pemodal|venture capital/i },
};

const cari = (kamus: Record<string, { pola: RegExp }>, t: string) => new Set(Object.keys(kamus).filter((k) => kamus[k].pola.test(t)));
export const layananDari = (t: string) => cari(LAYANAN, t);
export const segmenDari = (t: string) => cari(SEGMEN, t);
export const namaLayanan = (k: Iterable<string>) => [...k].map((x) => LAYANAN[x]?.nama ?? x).join(", ");
export const namaSegmen = (k: Iterable<string>) => [...k].map((x) => SEGMEN[x]?.nama ?? x).join(", ");

/** "Lampu untuk hotel dan kafe": yang dijual lampu, hotel dan kafe adalah pembelinya. */
export const tanpaPembeli = (t: string) => t.replace(/\b(untuk|bagi|kepada|khusus|for)\b[^.;\n]*/gi, " ");

/** Bidang B yang sering ikut memilihkan vendor bidang A bagi kliennya. */
export const PEREKOMENDASI: Record<string, string[]> = {
  pencahayaan: ["desain_interior", "arsitek", "kontraktor"],
  furnitur: ["desain_interior", "arsitek", "kontraktor"],
  peralatan_dapur: ["kontraktor", "desain_interior"],
  kontraktor: ["arsitek", "desain_interior"],
  software_hr: ["konsultan_sdm", "rekrutmen"],
  training: ["konsultan_sdm"],
  asuransi: ["konsultan_sdm"],
  kemasan: ["desain_grafis"],
  percetakan: ["eo", "agensi_digital", "desain_grafis"],
  katering: ["eo"],
  hotel: ["eo", "travel"],
  merchandise: ["eo"],
  video: ["eo", "agensi_digital"],
  notaris: ["agen_properti", "legal", "pembiayaan"],
  pembiayaan: ["agen_properti"],
};

/** Power team: bidang yang dipakai pembeli yang sama pada satu situasi, tanpa bersaing. */
export const SITUASI_BERSAMA: { nama: string; layanan: string[] }[] = [
  { nama: "membangun atau merenovasi tempat usaha", layanan: ["desain_interior", "arsitek", "kontraktor", "pencahayaan", "furnitur", "peralatan_dapur", "agen_properti", "it_support"] },
  { nama: "menambah karyawan dan membenahi tim", layanan: ["rekrutmen", "software_hr", "konsultan_sdm", "training", "coaching", "asuransi"] },
  { nama: "mengadakan acara perusahaan", layanan: ["eo", "katering", "hotel", "percetakan", "merchandise", "video", "travel"] },
  { nama: "mendirikan atau membesarkan badan usaha", layanan: ["notaris", "akuntan", "pajak", "legal", "pembiayaan", "konsultan_bisnis"] },
  { nama: "meluncurkan atau memasarkan produk", layanan: ["agensi_digital", "desain_grafis", "video", "pr", "percetakan", "kemasan"] },
  { nama: "menjalankan usaha makanan", layanan: ["supplier_bahan", "peralatan_dapur", "kemasan", "logistik"] },
];
