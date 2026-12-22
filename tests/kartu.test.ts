import { describe, expect, it } from "vitest";
import { ISI_AWAL } from "@/lib/kartu-awal";
import { isiYangKosong, periksaIsian, perluTerjemah, rapikanAlamat, rapikanWa, semuaTeks, skemaIsi } from "@/lib/kartu-dasar";

describe("kartu nama", () => {
  it("isi awal lolos skema dan tidak berubah saat diperiksa", () => {
    const h = skemaIsi.safeParse(ISI_AWAL);
    expect(h.error?.issues ?? []).toEqual([]);
    expect(h.data).toEqual(ISI_AWAL);
  });
  it("isi awal lengkap dua bahasa, tanpa em dash dan tanpa nomor telepon", () => {
    expect(semuaTeks(ISI_AWAL).filter(({ teks }) => Boolean(teks.id) !== Boolean(teks.en))).toEqual([]);
    expect(JSON.stringify(ISI_AWAL)).not.toMatch(/\u2014|08\d{8}|628\d{7}/);
  });
  it("nomor WhatsApp dirapikan ke bentuk yang sama", () => {
    for (const v of ["0811 5550 0100", "+62 811-5550-0100", "6281155500100", "81155500100", "+62 (0)811 5550 0100", "0062 811 5550 0100"]) expect(rapikanWa(v)).toBe("6281155500100");
    expect(rapikanWa("+65 5550 0100")).toBe("6555500100");
    for (const v of ["", "0811", "abc", "0".repeat(12)]) expect(rapikanWa(v)).toBe("");
  });
  it("alamat berbahaya dinetralkan", () => {
    expect(rapikanAlamat("mitologiinspira.com")).toBe("https://mitologiinspira.com");
    expect(rapikanAlamat("biogains")).toBe("biogains");
    expect(rapikanAlamat("")).toBe("");
    for (const u of ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "data:text/html,x", "//evil.com"]) expect(rapikanAlamat(u)).toMatch(/^(https:\/\/|$)/);
  });
  it("isian tamu diperiksa per kolom", () => {
    expect(periksaIsian(null)).toEqual({ ok: false, salah: ["nama", "wa", "bisnis", "asal"] });
    expect(periksaIsian({ nama: "Sari", wa: "0811 5550 0100", bisnis: "Kopi Sari", asal: "bni", chapter: "" })).toEqual({ ok: false, salah: ["chapter"] });
    expect(periksaIsian({ nama: " <b>Sari</b>  W ", wa: "0811 5550 0100", bisnis: "", asal: "lain", chapter: "Grow" })).toEqual({ ok: true, isian: { nama: "b Sari /b W", wa: "6281155500100", bisnis: "", asal: "lain", chapter: "" } });
  });
  it("orang yang sudah tercatat tidak tertimpa", () => {
    const r = isiYangKosong({ nama: "Sari", produk: "Kopi", kota: null, mitra: [] }, { nama: "sari", produk: "Teh", kota: "Bandung", mitra: ["A"], email: "" });
    expect(r).toEqual({ isi: { kota: "Bandung", mitra: ["A"] }, beda: ["produk: Teh"] });
  });
  it("hanya teks yang berubah yang diterjemahkan", () => {
    const b = structuredClone(ISI_AWAL);
    b.bni.kartu.reverse();
    expect(perluTerjemah(ISI_AWAL, b)).toEqual([]);
    b.bni.sapa.id = "Halo,";
    b.non.sapa = { id: "Hai,", en: "Hey," };
    expect(perluTerjemah(ISI_AWAL, b)).toEqual([{ id: "Halo,", en: "Thank you," }]);
  });
});
