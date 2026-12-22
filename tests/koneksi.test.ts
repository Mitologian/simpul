import { describe, expect, it } from "vitest";
import { bisaJawab, drafKoneksi, isiKartu, namaLink, sisiDi, statusKoneksi } from "@/lib/koneksi-dasar";

const m = { aId: "A", bId: "B", jalur: "cocok_langsung", status: "japri", jawabA: "belum", jawabB: "belum" };
const org = (nama: string, izin: string[] = []) => ({ nama, bisnis: `PT ${nama}`, industri: "F&B", subIndustri: null, produk: "Kopi", wilayah: "Bandung", izinBagikan: izin });

describe("halaman koneksi", () => {
  it("yang butuh menjawab dulu, penyedia menyusul", () => {
    expect(sisiDi(m, "B")).toBe("b");
    expect(sisiDi(m, "X")).toBeNull();
    expect(bisaJawab({ ...m, status: "antrean" }, "b")).toBe(false);
    expect([bisaJawab(m, "b"), bisaJawab(m, "a")]).toEqual([true, false]);
    expect([bisaJawab({ ...m, jawabB: "mau" }, "b"), bisaJawab({ ...m, jawabB: "mau" }, "a")]).toEqual([false, true]);
  });
  it("penolakan pihak lain tidak disebut", () => {
    expect(statusKoneksi(m, "b")).toBeNull();
    expect(statusKoneksi({ ...m, jawabB: "mau", jawabA: "tidak", status: "dilewati" }, "b")).toBe("Belum berlanjut saat ini");
    expect(statusKoneksi({ ...m, jawabB: "tidak", status: "dilewati" }, "b")).toBeNull();
    expect(statusKoneksi({ ...m, jawabB: "mau", jawabA: "mau", status: "deal" }, "a")).toBe("Sudah dikenalkan");
  });
  it("kartu hanya memuat yang diizinkan pemiliknya", () => {
    const tertutup = isiKartu("b", "cocok_langsung", org("Ani"), org("Budi"));
    expect(JSON.stringify(tertutup)).not.toMatch(/"Ani|Kopi|Bandung/);
    expect(isiKartu("b", "cocok_langsung", org("Ani", ["Nama dan WhatsApp", "Wilayah"]), org("Budi")).kartu.baris).toEqual([["Wilayah", "Bandung"]]);
  });
  it("nama di link: nama depan, huruf nama belakang hanya kalau kembar", () => {
    const semua = ["Andi Gunawan", "Andi Wijaya", "Dr. Sari Kusuma, MM", "Rina", "Rina"];
    expect(semua.map((x) => namaLink(x, semua))).toEqual(["andig", "andiw", "sari", "rina", "rina"]);
    expect(namaLink("José (Kopi Senja)", [])).toBe("jose");
    expect(namaLink("", [])).toBe("koneksi");
  });
  it("pesan menyebut jumlah kartu", () => {
    expect(drafKoneksi("Andi", 3, "https://x/o/t")).toContain("3 koneksi");
  });
});
