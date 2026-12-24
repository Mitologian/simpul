import { describe, expect, it } from "vitest";
import { BOBOT_DASAR, nilaiPasangan, type ProfilCocok } from "@/lib/cocok";
import { buktiCocok, caraMulai, rincianSkor } from "@/lib/rincian-cocok";
import { bacaTinjau, promptTinjau } from "@/lib/tinjau-dasar";

const P = (o: Partial<ProfilCocok> & { id: string }): ProfilCocok => ({
  nama: o.id, bisnis: o.id, industri: null, subIndustri: null, produk: null, pembeliIdeal: null, wilayah: null, nilaiTransaksi: null,
  sedangMencari: null, urgensi: null, mitraSearah: null, kenalCoach: true, klien: false, kedalaman: 2, data: {}, ...o,
});
const k = { bobot: BOBOT_DASAR, kenalan: new Map(), riwayat: new Map(), sudah: new Set<string>() };
const box = P({ id: "Kiki Amalia", bisnis: "Kemas Jaya", subIndustri: "Kemasan", produk: "Box custom", wilayah: "Jakarta" });
const kafe = P({ id: "Tono", bisnis: "Kopi Tono", subIndustri: "Kafe", wilayah: "Jakarta", data: { butuh: ["Kemasan"] } });
const m = nilaiPasangan(box, kafe, new Map(), k)!;

describe("rincian kecocokan", () => {
  it("bukti sama dengan yang membuat usulan", () => {
    expect(m.alasan).toBe("Kopi Tono rutin memakai vendor kemasan, dan itu yang dijual Kemas Jaya.");
    expect(buktiCocok(m, box, kafe, null)[0].judul).toBe("Tono rutin memakainya");
    expect(caraMulai(m, box, kafe).langkah).toContain("Kenalkan");
  });
  it("jumlah poin sama dengan skor", () => {
    for (const u of [null, "Sekarang", "3 bulan lagi"]) {
      const b = { ...kafe, urgensi: u }, x = nilaiPasangan(box, b, new Map(), k)!;
      const r = rincianSkor(x, BOBOT_DASAR, box, b, null)!;
      expect(r.total).toBe(x.skor);
      expect(r.baris.reduce((s, y) => s + y.poin, 0)).toBe(x.skor);
    }
  });
  it("simpul lama tanpa faktor tidak membuat rincian palsu", () => {
    expect(rincianSkor({ ...m, faktor: {} as never }, BOBOT_DASAR, box, kafe, null)).toBeNull();
  });
});

describe("pemeriksaan AI", () => {
  it("hanya jawaban yang jelas yang dipakai", () => {
    const r = bacaTinjau({ hasil: [{ i: 0, layak: true, alasan: "Pas \u2014 sekali", langkah: "Tanya dulu" }, { i: 0, layak: false, alasan: "ganda" }, { i: 1, layak: "tidak" }, { i: 9, layak: false, alasan: "x" }, { i: 2, layak: false }] }, 3);
    expect(r).toEqual([{ i: 0, layak: true, alasan: "Pas, sekali", langkah: "Tanya dulu" }]);
    expect(bacaTinjau(null, 3)).toEqual([]);
  });
  it("prompt membawa pengetahuan buku dan penolakan Coach", () => {
    const t = promptTinjau("SPIN", "- A dan B: Skala tidak cocok");
    expect(t).toContain("SPIN");
    expect(t).toContain("Skala tidak cocok");
  });
});
