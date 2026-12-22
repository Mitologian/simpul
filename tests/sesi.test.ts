import { describe, expect, it } from "vitest";
import { judulSesi, pecahJanji } from "@/lib/sesi-dasar";
import { tahapPeluang, tombolBerhasil } from "@/lib/tahap-peluang";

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
  it("alasan lama Sudah ditawarkan dibaca sebagai menunggu jawaban", () => {
    expect(tahapPeluang({ status: "dilewati", catatan: "Sudah ditawarkan" })).toBe("ditawarkan");
    expect(tahapPeluang({ status: "dilewati", catatan: "Data salah" })).toBe("dilewati");
    expect(tahapPeluang({ status: "aneh", catatan: null })).toBe("baru");
  });
  it("tombol hasil mengikuti jenis", () => expect(tombolBerhasil("jual")).toBe("Jadi klien"));
});
