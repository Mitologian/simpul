import { describe, expect, it } from "vitest";
import { BALIK, KOLOM, gabungIsi, periksaMinta, rapikanChapter, rapikanIsi, rapikanSesi } from "@/lib/mcp-dasar";
import { tujuanMasuk } from "@/lib/lanjut";

const sumber = "https://simpul.contoh/api/mcp";
const minta = { client_id: "claude", redirect_uri: BALIK, response_type: "code", code_challenge: "a".repeat(43), code_challenge_method: "S256", resource: sumber, state: "x" };

describe("koneksi Claude", () => {
  it("kunci kolom unik, tanpa izin data, fee, dan status klien", () => {
    const k = KOLOM.map((x) => x.kunci);
    expect(new Set(k).size).toBe(k.length);
    for (const x of ["izin", "izinBagikan", "klien", "fee", "dihapusAt", "kenalCoach"]) expect(k).not.toContain(x);
  });

  it("merapikan nilai dan menolak yang tidak sah", () => {
    const r = rapikanIsi({ nama: "  Budi \n Santoso ", wa: "0811 2060 043", b2: "b2b", good: ["HRD", "HRD", "Hotel"], pembeliIdeal: ["F&B", "Hotel"], urgensi: "kapan-kapan", klien: "ya", kota: "", email: "salah" });
    expect(r.isi).toEqual({ nama: "Budi Santoso", wa: "628112060043", b2: "B2B", good: ["HRD", "Hotel"], pembeliIdeal: "F&B, Hotel" });
    expect(r.galat).toHaveLength(4);
    expect(rapikanIsi(["x"]).galat).toHaveLength(1);
  });

  it("tidak menimpa isi lama tanpa persetujuan", () => {
    const lama = { kolom: { bisnis: "-", produk: "Katering", wa: "0811-2060-043", kota: null }, data: { chapter: "Grow" } };
    const baru = { bisnis: "PT Maju", produk: "Katering kantor", wa: "628112060043", kota: "Bandung", chapter: "Star" };
    const a = gabungIsi(lama, baru);
    expect(a.kolom).toEqual({ bisnis: "PT Maju", kota: "Bandung" });
    expect(a.data).toEqual({});
    expect(a.beda.map((x) => x.kolom)).toEqual(["produk", "chapter"]);
    const b = gabungIsi(lama, baru, ["produk"]);
    expect(b.kolom.produk).toBe("Katering kantor");
    expect(b.diganti).toEqual([{ kolom: "produk", sekarang: "Katering", usulan: "Katering kantor" }]);
  });

  it("chapter memakai ejaan resmi dan region dari daftar", () => {
    const d = { chapter: { Multiply: "Bandung" }, region: [] };
    expect(rapikanChapter({ chapter: "bni multiply", region: "Bali" }, d)).toEqual({ chapter: "Multiply", region: "Bandung" });
    expect(gabungIsi({ kolom: {}, data: {} }, { chapter: "Multiply" }).data).toEqual({ chapter: "Multiply", bni: true });
  });

  it("catatan pertemuan: tanggal dan jenis harus jelas, esai tidak dipotong", () => {
    const h = "2026-12-22";
    expect(rapikanSesi({ jenis: "121", dibahas: " Baris 1\nBaris 2 ", janji: ["Kirim  proposal", ""] }, h)).toEqual({ sesi: { tanggal: h, luar: false, dibahas: "Baris 1\nBaris 2", nextStep: null, janji: ["Kirim proposal"] }, galat: [] });
    for (const x of [{ jenis: "lain" }, { tanggal: "2026-12-23" }, { tanggal: "2026-02-30" }, { tanggal: "kemarin" }, { dibahas: "" }, { dibahas: "a".repeat(8001) }, { langkah_berikutnya: "a".repeat(301) }])
      expect(rapikanSesi({ jenis: "121", dibahas: "isi", ...x }, h).galat).toHaveLength(1);
  });

  it("izin hanya untuk Claude, dengan PKCE dan alamat yang cocok", () => {
    expect(periksaMinta(minta, sumber).ok).toBe(true);
    for (const x of [{ redirect_uri: "https://jahat.contoh" }, { client_id: "lain" }, { code_challenge_method: "plain" }, { code_challenge: "" }, { resource: "https://lain.contoh/api/mcp" }, { response_type: "token" }])
      expect(periksaMinta({ ...minta, ...x }, sumber).ok).toBe(false);
  });

  it("setelah login hanya kembali ke halaman izin", () => {
    const toko = (v?: string) => ({ get: () => (v ? { value: v } : undefined), delete: () => {} });
    expect(tujuanMasuk(toko("/sambung?a=1"))).toBe("/sambung?a=1");
    for (const v of [undefined, "//jahat.contoh", "https://jahat.contoh", "/network"]) expect(tujuanMasuk(toko(v))).toBe("/");
  });
});
