import { describe, expect, it } from "vitest";
import { judulSesi, pecahJanji } from "@/lib/sesi-dasar";
import { bacaHasil, langkahPeluang, tahapPeluang } from "@/lib/tahap-peluang";

describe("riwayat pertemuan", () => {
  it("nomor 121 tidak menghitung obrolan di luar 121, terbaru dulu", () => {
    expect(judulSesi([{ sumber: "update" }, { sumber: "manual" }, { sumber: "update" }, { sumber: "impor" }]))
      .toEqual(["Obrolan di luar 121", "121 ke-2", "Obrolan di luar 121", "121 ke-1"]);
  });
  it("janji satu per baris, tanpa penanda daftar dan duplikat", () => {
    expect(pecahJanji("- Kirim proposal\n\n2. Kenalkan ke Rina\n- Kirim proposal")).toEqual(["Kirim proposal", "Kenalkan ke Rina"]);
  });
});

describe("alur peluang", () => {
  it("alasan lama Sudah ditawarkan dan tahap dikejar dibaca sebagai ditawarkan", () => {
    expect(tahapPeluang({ status: "dilewati", catatan: "Sudah ditawarkan" })).toBe("ditawarkan");
    expect(tahapPeluang({ status: "dilewati", catatan: "Data salah" })).toBe("dilewati");
    expect(tahapPeluang({ status: "dikejar", catatan: null })).toBe("ditawarkan");
    expect(tahapPeluang({ status: "aneh", catatan: null })).toBe("baru");
  });
  it("hasil dari form catatan 121", () => {
    expect(bacaHasil("")).toBeNull();
    expect(bacaHasil("dilewati")).toBeNull();
    expect(bacaHasil("berhasil")).toEqual({ status: "berhasil", catatan: null });
    expect(bacaHasil("gagal:Belum butuh")).toEqual({ status: "gagal", catatan: "Belum butuh" });
  });
  it("langkah kartu mengikuti jadwal dan catatan 121", () => {
    const d = new Date();
    expect(langkahPeluang({})).toBe("jadwalkan");
    expect(langkahPeluang({ jadwal: d, sesi: { tanggal: "2026-12-22", inti: "" } })).toBe("terjadwal");
    expect(langkahPeluang({ terlewat: d })).toBe("catat");
    expect(langkahPeluang({ sesi: { tanggal: "2026-12-22", inti: "" } })).toBe("putuskan");
  });
});
