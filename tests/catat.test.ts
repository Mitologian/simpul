import { describe, expect, it } from "vitest";
import { KOSONG, promptEkstrak, rapikanCatat } from "@/lib/catat";

describe("catat 121", () => {
  it("merapikan hasil ekstraksi model", () => {
    const h = rapikanCatat({
      profil: { produk: "  Lampu   dekoratif ", pembeliIdeal: ["Kafe", "Hotel"], email: "x@y.z", wilayah: "" },
      sesi: { bread: "Konsultasi Rp 2 jt", bocor: "abaikan" },
      dibahas: "Bahas cabang.\nSepakat ketemu lagi. ",
      siapa_dikenal: "Mas Arif, Kopi Senja",
      cocok_jadi_klien: "Mungkin",
      next_step: "Kenalkan ke Lumina",
      ragu: ["pembeliIdeal", "wilayah", "tidak_ada"],
    });
    expect(h.profil).toEqual({ produk: "Lampu dekoratif", pembeliIdeal: "Kafe, Hotel" });
    expect(h.sesi).toEqual({ bread: "Konsultasi Rp 2 jt" });
    expect(h.dibahas).toBe("Bahas cabang.\nSepakat ketemu lagi.");
    expect(h.cocokJadiKlien).toBe("mungkin");
    expect(h.ragu).toEqual(["pembeliIdeal"]);
    expect(h.siapaDikenal).toBe("Mas Arif, Kopi Senja");
  });

  it("masukan rusak jadi hasil kosong", () => {
    expect(rapikanCatat(null)).toEqual(KOSONG);
    expect(rapikanCatat({ cocok_jadi_klien: "pasti" }).cocokJadiKlien).toBe("");
  });

  it("prompt menyebut nama dan semua kolom", () => {
    const p = promptEkstrak("Sari", "Ruang Rupa");
    expect(p).toContain("Sari dari Ruang Rupa");
    expect(p).toContain('"meat"');
    expect(p).toContain('"mitraSearah"');
  });
});
