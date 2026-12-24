"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { segarkanPeluang, segarkanSimpul } from "@/lib/aksi-peluang";

const MAKS_PUTARAN = 10;

/** Satu tombol untuk menghitung ulang semua rekomendasi. Dikerjakan bertahap supaya tidak ada satu permintaan yang terlalu lama. */
export function SegarkanAI({ aktif, sisa }: { aktif: boolean; sisa: number }) {
  const router = useRouter();
  const [jalan, setJalan] = useState("");
  const [hasil, setHasil] = useState<{ teks: string; galat?: boolean } | null>(null);

  async function mulai() {
    setHasil(null);
    const teks: string[] = [];
    let galat = "";
    try {
      setJalan("Menilai ulang antar network…");
      const s = await segarkanSimpul();
      teks.push(`Antar network: ${s.baru} usulan baru, ${s.disaring} ditutup.`);
      let baru = 0, ditarik = 0, dinilai = 0, tersisa = sisa;
      for (let k = 0; aktif && k < MAKS_PUTARAN; k++) {
        setJalan(tersisa ? `Menilai peluang Coach, ${tersisa} profil lagi…` : "Menilai peluang Coach…");
        const h = await segarkanPeluang();
        baru += h.baru; ditarik += h.ditarik; dinilai += h.dinilai; tersisa = h.sisa; galat = h.galat ?? "";
        if (galat || !h.dinilai || !h.sisa) break;
      }
      teks.push(dinilai ? `Untuk Coach: ${dinilai} profil dinilai, ${baru} peluang baru, ${ditarik} usulan lama ditarik.` : galat ? "" : "Untuk Coach: tidak ada profil yang berubah.");
      if (tersisa && !galat) teks.push(`${tersisa} profil lagi dinilai nanti malam, atau tekan sekali lagi.`);
    } catch {
      galat = "Terputus sebelum selesai. Yang sudah dinilai tetap tersimpan, tekan lagi untuk melanjutkan.";
    }
    setJalan("");
    setHasil({ teks: [...teks, galat].filter(Boolean).join(" "), galat: Boolean(galat) });
    router.refresh();
  }

  return (
    <div style={{ marginTop: 10 }}>
      <div className="row">
        <button type="button" className="btn sm line" data-kabar="" disabled={Boolean(jalan)} onClick={mulai}>{jalan ? "Sedang menyegarkan" : "Segarkan rekomendasi"}</button>
        <span className="sub" role="status">{jalan ? `${jalan} Jangan tutup halaman ini.` : hasil ? "" : sisa ? `${sisa} profil baru atau berubah sejak terakhir dinilai.` : "Semua profil sudah dinilai. Disegarkan otomatis tiap malam."}</span>
      </div>
      {hasil && <p className="hint" role={hasil.galat ? "alert" : "status"} style={{ marginTop: 8 }}>{hasil.teks}</p>}
    </div>
  );
}
