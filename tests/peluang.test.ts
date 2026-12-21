import { describe, expect, it } from "vitest";
import { profilRingkas, rapikanPeluang } from "../src/lib/peluang-dasar";

describe("peluang", () => {
  it("menyaring keluaran AI", () => {
    const h = rapikanPeluang({ peluang: [
      { i: 0, jenis: "jual", produk: "Team Synergy 1 hari", alasan: "Timnya 120 orang", langkah: "Ajak ngobrol", skor: 140 },
      { i: 0, jenis: "kolaborasi", produk: "Mitra venue", alasan: "Punya hotel", skor: 60 },
      { i: 0, jenis: "referral", produk: "Kenalkan HR", alasan: "Kenal HR", skor: 50 },
      { i: 5, jenis: "jual", produk: "x", alasan: "y" },
      { i: 1, jenis: "aneh", produk: "x", alasan: "y" },
      { i: 1, jenis: "jual", produk: "", alasan: "y" },
    ] }, 2);
    expect(h).toHaveLength(2);
    expect(h[0].skor).toBe(100);
    expect(rapikanPeluang(null, 3)).toEqual([]);
  });
  it("ringkasan profil tanpa kontak", () => {
    const r = profilRingkas({ nama: "Juan", bisnis: "Villa", data: { chapter: "Multiply", butuh: ["Tamu korporat"] }, klien: false });
    expect(r).toEqual({ nama: "Juan", bisnis: "Villa", butuh: "Tamu korporat", chapter: "BNI Multiply" });
  });
});

describe("keputusan", () => {
  it("format contoh untuk AI", async () => {
    const { teksKeputusan, promptPeluang } = await import("../src/lib/peluang-dasar");
    const t = teksKeputusan([{ status: "dilewati", catatan: "Terlalu kecil", produk: "Team Synergy", jenis: "jual", nama: "A", bisnis: "Kafe", industri: null }]);
    expect(t).toBe("- [DILEWATI: Terlalu kecil] Team Synergy (jual) untuk A, Kafe");
    expect(promptPeluang("B", { keputusan: t })).toContain("KEPUTUSAN COACH TERBARU");
  });
});
