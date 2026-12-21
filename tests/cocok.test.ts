import { describe, expect, it } from "vitest";
import { BOBOT_DASAR, cariKandidat, nilaiPasangan, pelajariBobot, type Konteks, type ProfilCocok } from "@/lib/cocok";

const P = (o: Partial<ProfilCocok> & { id: string }): ProfilCocok => ({
  nama: o.id, bisnis: o.id, industri: null, subIndustri: null, produk: null, pembeliIdeal: null, wilayah: null, nilaiTransaksi: null,
  sedangMencari: null, urgensi: null, mitraSearah: null, kenalCoach: true, klien: false, kedalaman: 2, data: {}, ...o,
});
const ctx = (o: Partial<Konteks> = {}): Konteks => ({ bobot: BOBOT_DASAR, kenalan: new Map(), riwayat: new Map(), sudah: new Set(), ...o });

const lampu = P({ id: "lampu", nama: "Hendra Wijaya", bisnis: "Lumina Lighting", industri: "Interior & properti", subIndustri: "Pencahayaan", produk: "Lampu dekoratif", pembeliIdeal: "Kafe, Hotel", wilayah: "Jabodetabek", klien: true });
const interior = P({ id: "interior", nama: "Sari Kusuma", bisnis: "Ruang Rupa Studio", industri: "Interior & properti", subIndustri: "Desain interior", pembeliIdeal: "Kafe, Restoran", wilayah: "Jabodetabek" });
const kafe = P({ id: "kafe", nama: "Arif", bisnis: "Kopi Senja", industri: "F&B", subIndustri: "Kafe", wilayah: "Jabodetabek", urgensi: "Sekarang", kenalCoach: false, kedalaman: 0 });
const pesaing = P({ id: "pesaing", bisnis: "Terang Abadi", industri: "Interior & properti", subIndustri: "Pencahayaan", pembeliIdeal: "Kafe" });
const hr = P({ id: "hr", bisnis: "Talenta HR", industri: "SDM & pengembangan", subIndustri: "Rekrutmen", pembeliIdeal: "Hotel, Ritel", wilayah: "Bali" });

describe("pencocokan", () => {
  const semua = new Map([lampu, interior, kafe, pesaing, hr].map((p) => [p.id, p]));

  it("influencer: interior designer untuk pebisnis lampu", () => {
    const k = nilaiPasangan(lampu, interior, semua, ctx());
    expect(k?.jalur).toBe("influencer");
    expect(k!.skor).toBeGreaterThanOrEqual(55);
    expect(k!.alasan).toContain("Sari");
  });

  it("cocok langsung, lalu jalur hangat kalau ada kenalan", () => {
    expect(nilaiPasangan(lampu, kafe, semua, ctx())?.jalur).toBe("cocok_langsung");
    const hangat = nilaiPasangan(lampu, kafe, semua, ctx({ kenalan: new Map([["kafe", "interior"]]) }));
    expect(hangat?.jalur).toBe("jalur_hangat");
    expect(hangat?.viaId).toBe("interior");
    expect(hangat!.skor).toBeGreaterThan(nilaiPasangan(lampu, kafe, semua, ctx())!.skor);
  });

  it("pesaing, daftar jangan, dan pasangan lama tidak diusulkan", () => {
    expect(nilaiPasangan(lampu, pesaing, semua, ctx())).toBeNull();
    expect(nilaiPasangan({ ...lampu, data: { jangan: "Kopi Senja" } }, kafe, semua, ctx())).toBeNull();
    expect(nilaiPasangan(lampu, kafe, semua, ctx({ sudah: new Set(["kafe|lampu"]) }))).toBeNull();
  });

  it("sinyal beli menaikkan urgensi", () => {
    const a = { ...lampu, data: { sinyal: ["Buka cabang"] } };
    const b = { ...kafe, data: { sinyal_terdeteksi: ["Buka cabang"] } };
    const k = nilaiPasangan(a, b, semua, ctx());
    expect(k?.jalur).toBe("sinyal_beli");
    expect(k?.faktor.urgensi).toBe(1);
  });

  it("gejala dari catatan 121 dan kalimat pemicu jadi sinyal beli", async () => {
    const { sinyalDariMasalah } = await import("@/lib/cocok");
    expect(sinyalDariMasalah("Mau buka 5 gerai baru tahun depan")).toEqual(["Buka cabang"]);
    const a = { ...lampu, data: { sinyal: ["Buka cabang"] } };
    const b = { ...kafe, data: { masalah: "Mau buka cabang di Bekasi" } };
    const k = nilaiPasangan(a, b, semua, ctx());
    expect(k?.jalur).toBe("sinyal_beli");
    expect(k?.alasan).not.toContain("Bekasi");
    expect(k?.peluang).toContain("Mau buka cabang di Bekasi");
    const a2 = { ...hr, klien: true, data: { trigger: "karyawan sering keluar, susah cari kepala toko" } };
    const b2 = { ...kafe, data: { masalah: "Kepala toko sering keluar" } };
    expect(nilaiPasangan(a2, b2, semua, ctx())?.jalur).toBe("sinyal_beli");
  });

  it("saringan: yang tidak layak dirujuk tidak diusulkan", () => {
    expect(nilaiPasangan({ ...lampu, data: { layak: "Tidak" } }, kafe, semua, ctx())).toBeNull();
    const ya = nilaiPasangan({ ...lampu, data: { layak: "Ya" } }, kafe, semua, ctx())!;
    expect(ya.skor).toBeGreaterThan(nilaiPasangan(lampu, kafe, semua, ctx())!.skor);
  });

  it("cariKandidat: klien didahulukan, bukan klien hanya Mitra Searah, tanpa duplikat", () => {
    const hasil = cariKandidat([lampu, interior, kafe, pesaing, hr], ctx());
    expect(hasil.length).toBeGreaterThan(0);
    for (const x of hasil) if (x.aId !== "lampu") expect(x.jalur).toBe("mitra_searah");
    const kunci = hasil.map((x) => [x.aId, x.bId].sort().join("|"));
    expect(new Set(kunci).size).toBe(kunci.length);
  });

  it("bobot belajar hanya setelah deal cukup, dan bergeser ke faktor yang berhasil", () => {
    const sedikit = pelajariBobot([{ faktor: { jalur_kenal: 1 }, berhasil: true }, { faktor: { jalur_kenal: 0 }, berhasil: false }]);
    expect(sedikit.berubah).toBe(false);
    const data = [
      ...Array.from({ length: 6 }, () => ({ faktor: { jalur_kenal: 0.9, kecocokan: 0.6 }, berhasil: true })),
      ...Array.from({ length: 6 }, () => ({ faktor: { jalur_kenal: 0.2, kecocokan: 0.6 }, berhasil: false })),
    ];
    const r = pelajariBobot(data);
    expect(r.berubah).toBe(true);
    expect(r.bobot.jalur_kenal).toBeGreaterThan(BOBOT_DASAR.jalur_kenal);
    expect(Object.values(r.bobot).reduce((s, x) => s + x, 0)).toBeCloseTo(1, 2);
  });
});
