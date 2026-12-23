import { describe, expect, it } from "vitest";
import { BOBOT_DASAR, cariBukti, cariKandidat, nilaiPasangan, pelajariBobot, type Konteks, type ProfilCocok } from "@/lib/cocok";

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

  it("cocok dengan target saja tidak cukup, kecuali ada yang bisa mengenalkan", () => {
    expect(nilaiPasangan(lampu, kafe, semua, ctx())).toBeNull();
    const hangat = nilaiPasangan(lampu, kafe, semua, ctx({ kenalan: new Map([["kafe", "interior"]]) }));
    expect(hangat?.jalur).toBe("jalur_hangat");
    expect(hangat?.viaId).toBe("interior");
    expect(hangat?.peluang).toContain("Perlu digali");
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
    expect(k?.peluang).toContain("Perlu digali");
    expect(cariBukti(a, b)[0].isi).toContain("Mau buka cabang di Bekasi");
    const a2 = { ...hr, klien: true, data: { trigger: "karyawan sering keluar, susah cari kepala toko" } };
    const b2 = { ...kafe, data: { masalah: "Kepala toko sering keluar" } };
    expect(nilaiPasangan(a2, b2, semua, ctx())?.jalur).toBe("sinyal_beli");
  });

  it("saringan: yang tidak layak dirujuk tidak diusulkan", () => {
    const b = { ...kafe, data: { butuh: ["Furnitur & interior"] } }, mebel = { ...lampu, subIndustri: "Furnitur", produk: "Kursi dan meja" };
    expect(nilaiPasangan({ ...mebel, data: { layak: "Tidak" } }, b, semua, ctx())).toBeNull();
    const ya = nilaiPasangan({ ...mebel, data: { layak: "Ya" } }, b, semua, ctx())!;
    expect(ya.skor).toBeGreaterThan(nilaiPasangan(mebel, b, semua, ctx())!.skor);
  });

  it("cariKandidat: tanpa duplikat dan dibatasi per orang", () => {
    const hasil = cariKandidat([lampu, interior, kafe, pesaing, hr], ctx());
    expect(hasil.length).toBeGreaterThan(0);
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

describe("bukti bisnis, bukan kata yang sama", () => {
  const o = (id: string, x: Partial<ProfilCocok>) => P({ id, wilayah: "Jabodetabek", ...x });
  const nilai = (a: ProfilCocok, b: ProfilCocok) => nilaiPasangan(a, b, new Map(), ctx());

  it("kata umum yang sama tidak menghasilkan simpul", () => {
    const a = o("Ani", { subIndustri: "Asuransi", produk: "Asuransi jiwa untuk perusahaan dan keluarga", pembeliIdeal: "Pemilik perusahaan", mitraSearah: "Semua orang yang punya klien perusahaan" });
    const b = o("Budi", { subIndustri: "Percetakan", produk: "Cetak brosur untuk perusahaan", pembeliIdeal: "Perusahaan besar, pemilik usaha", mitraSearah: "Perusahaan apa saja" });
    expect(nilai(a, b)).toBeNull();
    expect(nilai(b, a)).toBeNull();
  });
  it("target sama tapi bidangnya tidak berhubungan ditolak", () => {
    expect(nilai(o("Lina", { subIndustri: "Pencahayaan", pembeliIdeal: "Hotel" }), o("Rudi", { subIndustri: "Rekrutmen", pembeliIdeal: "Hotel" }))).toBeNull();
  });
  it("mitra searah: pembeli sama dan bidang saling melengkapi", () => {
    const r = nilai(o("Eko", { subIndustri: "Event organizer", pembeliIdeal: "Hotel, Korporat jasa" }), o("Vina", { subIndustri: "Travel", produk: "Travel dan tour", pembeliIdeal: "Korporat jasa" }));
    expect(r?.jalur).toBe("mitra_searah");
    expect(r?.alasan).toContain("acara perusahaan");
  });
  it("kebutuhan yang diucapkan paling kuat, juga untuk yang bukan klien Coach", () => {
    const a = o("Kiki", { subIndustri: "Kemasan", produk: "Box custom" });
    const cari = nilai(a, o("Tono", { subIndustri: "Kafe", sedangMencari: "Supplier", urgensi: "Sekarang", data: { dicari: "distributor kemasan" } }))!;
    const rutin = nilai(a, o("Tini", { subIndustri: "Kafe", data: { butuh: ["Kemasan"] } }))!;
    expect(cari.jalur).toBe("kebutuhan");
    expect(rutin.jalur).toBe("kebutuhan");
    expect(cari.skor).toBeGreaterThan(rutin.skor);
  });
  it("mencari klien bukan berarti membutuhkan jasanya", () => {
    expect(nilai(o("Kon", { subIndustri: "Kontraktor" }), o("Sup", { subIndustri: "IT support", sedangMencari: "Klien", data: { dicari: "kontraktor besar" } }))).toBeNull();
  });
  it("pembuka pintu dibaca juga dari nama kolom data impor", () => {
    const r = nilai(o("Gita", { subIndustri: "Furnitur", data: { goodReferral: "pemilik hotel di Bali" } }), o("Hari", { subIndustri: "Notaris", data: { siapaDikenal: "beberapa pemilik hotel" } }));
    expect(r?.jalur).toBe("pembuka_pintu");
  });
  it("pembeli di dalam kalimat produk tidak dianggap barang yang dijual", () => {
    const a = o("Lampu", { subIndustri: null, produk: "Lampu untuk hotel dan kontraktor", bisnis: "Terang" });
    expect(nilai(a, o("Dev", { subIndustri: "Sekolah", data: { butuh: ["Kontraktor & renovasi"] } }))).toBeNull();
  });
  it("referral yang tidak cocok menurut penyedia dihormati", () => {
    const b = o("Mikro", { subIndustri: "Kafe", data: { butuh: ["Kemasan"], tim: "1 sampai 5" } });
    expect(nilai(o("Kiki", { subIndustri: "Kemasan" }), b)).not.toBeNull();
    expect(nilai(o("Kiki", { subIndustri: "Kemasan", data: { bad: ["Usaha mikro"] } }), b)).toBeNull();
  });
});
