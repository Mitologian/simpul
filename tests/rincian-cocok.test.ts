import { describe, expect, it } from "vitest";
import { BOBOT_DASAR, nilaiPasangan, type ProfilCocok } from "@/lib/cocok";
import { buktiCocok, rincianSkor, ringkasCocok, targetSama } from "@/lib/rincian-cocok";

const P = (o: Partial<ProfilCocok> & { id: string }): ProfilCocok => ({
  nama: o.id, bisnis: o.id, industri: null, subIndustri: null, produk: null, pembeliIdeal: null, wilayah: null, nilaiTransaksi: null,
  sedangMencari: null, urgensi: null, mitraSearah: null, kenalCoach: true, klien: false, kedalaman: 2, data: {}, ...o,
});
const k = { bobot: BOBOT_DASAR, kenalan: new Map(), riwayat: new Map(), sudah: new Set<string>() };
const hr = P({ id: "Rina Sari", bisnis: "Talenta HR", industri: "SDM", subIndustri: "Rekrutmen", produk: "Rekrutmen manajer", pembeliIdeal: "Hotel, Ritel", wilayah: "Jakarta" });
const lampu = P({ id: "Hendra W", bisnis: "Lumina", industri: "Interior", subIndustri: "Pencahayaan", produk: "Lampu dekoratif", pembeliIdeal: "Kafe, Hotel", wilayah: "Jakarta" });
const m = nilaiPasangan(hr, lampu, new Map(), k)!;

describe("rincian kecocokan", () => {
  it("mitra searah menyebut target yang sama dan yang dijual masing-masing", () => {
    expect(m.jalur).toBe("mitra_searah");
    expect(ringkasCocok(m, hr, lampu)).toBe("Sama-sama membidik Hotel. Rina menjual rekrutmen manajer, Hendra menjual lampu dekoratif. Bisa saling merujuk klien.");
    expect(buktiCocok(m, hr, lampu, null)[0]).toMatchObject({ judul: "Target pembeli yang sama", lemah: false });
  });
  it("jumlah poin sama dengan skor", () => {
    for (const u of [null, "Sekarang", "3 bulan lagi"]) {
      const x = nilaiPasangan({ ...hr, urgensi: u }, lampu, new Map(), k)!;
      const r = rincianSkor(x, BOBOT_DASAR, hr, lampu, null)!;
      expect(r.total).toBe(x.skor);
      expect(r.baris.reduce((s, b) => s + b.poin, 0)).toBe(x.skor);
    }
  });
  it("kesamaan dari kata umum saja ditandai lemah", () => {
    expect(targetSama({ ...hr, pembeliIdeal: "Perusahaan tambang" }, { ...lampu, pembeliIdeal: "Perusahaan logistik" })?.lemah).toBe(true);
    expect(ringkasCocok(m, { ...hr, pembeliIdeal: "Perusahaan tambang" }, { ...lampu, pembeliIdeal: "Perusahaan logistik" })).toContain("kata umum");
  });
  it("simpul lama tanpa faktor tidak membuat rincian palsu", () => {
    expect(rincianSkor({ ...m, faktor: {} as never }, BOBOT_DASAR, hr, lampu, null)).toBeNull();
  });
});
