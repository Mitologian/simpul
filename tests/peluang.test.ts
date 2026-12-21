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
  it("ikut tahap hubungan dan catatan 121 terakhir", () => {
    const r = profilRingkas({ nama: "Ani", bisnis: "Distributor", kedalaman: 2, data: {} }, { tanggal: "2026-12-01", catatan: { notes: "Baru buka 3 cabang, susah dapat kepala cabang", bad: "" }, nextStep: "Ngobrol lagi Januari", cocokJadiKlien: "ya" });
    expect(r.hubungan).toBe("sudah 121, paham bisnisnya");
    expect(r.catatan_121_terakhir).toBe("2026-12-01. notes: Baru buka 3 cabang, susah dapat kepala cabang; cocok jadi klien: ya; next step: Ngobrol lagi Januari");
  });
  it("pengetahuan bawaan memuat 8 buku dan muat batas", async () => {
    const { PENGETAHUAN_BAWAAN } = await import("../src/lib/pengetahuan-dasar");
    expect(PENGETAHUAN_BAWAAN.match(/^\[/gm)).toHaveLength(8);
    expect(PENGETAHUAN_BAWAAN.length).toBeLessThanOrEqual(15000);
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
