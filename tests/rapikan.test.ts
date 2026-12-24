import { describe, expect, it } from "vitest";
import { butuhRagu, cariGanda, kunciPasangan, orangSama, terapkanButuh } from "@/lib/rapikan-dasar";
import { cariBukti, type ProfilCocok } from "@/lib/cocok";

const o = (nama: string, x: Partial<ProfilCocok> = {}): ProfilCocok => ({
  id: nama, nama, bisnis: `PT ${nama}`, industri: null, subIndustri: null, produk: null, pembeliIdeal: null, wilayah: null, nilaiTransaksi: null,
  sedangMencari: null, urgensi: null, mitraSearah: null, kenalCoach: true, klien: false, kedalaman: 2, data: {}, ...x,
});
const k = (id: string, nama: string, wa: string | null = null, email: string | null = null) => ({ id, nama, bisnis: "-", wa, email });

describe("profil ganda", () => {
  it("menemukan nama sama, nama dengan gelar, dan nomor yang ditulis berbeda", () => {
    const g = cariGanda([k("1", "Heri Nugraha", "0812 1111 2222"), k("2", "heri nugraha, S.E.", "+62 812-1111-2222"), k("3", "Heri Santoso"), k("4", "Heri")]);
    expect(g.map((x) => [x.a.id, x.b.id, x.sebab])).toEqual([["1", "2", "Nama sama, nomor WhatsApp sama"]]);
  });
  it("menghormati keputusan bukan orang yang sama", () => {
    const x = [k("1", "Budi Santoso"), k("2", "Budi Santoso")];
    expect(cariGanda(x)).toHaveLength(1);
    expect(cariGanda(x, [kunciPasangan("2", "1")])).toHaveLength(0);
  });
  it("form kedua hanya disatukan otomatis kalau nama dan nomor sama", () => {
    expect(orangSama({ nama: "Heri Nugraha", wa: "08121111222" }, { nama: "Heri Nugraha", wa: "628121111222" })).toBe(true);
    expect(orangSama({ nama: "Heri Nugraha", wa: "08121111222" }, { nama: "Heri Nugraha", wa: "08129999222" })).toBe(false);
    expect(orangSama({ nama: "Heri Nugraha", wa: "08121111222" }, { nama: "Sinta Dewi", wa: "08121111222" })).toBe(false);
    expect(orangSama({ nama: "Heri Nugraha", wa: null }, { nama: "Heri Nugraha", wa: null })).toBe(false);
  });
});

describe("rutin dibeli atau mitra", () => {
  const h = o("Hastomo", { subIndustri: "Training", mitraSearah: "Rekrutmen", data: { butuh: ["Rekrutmen", "Percetakan", "Asuransi"] } });
  it("menandai yang mungkin mitra, dan membiarkan yang jelas pembelian", () => {
    expect(butuhRagu(h).map((x) => [x.item, x.saran])).toEqual([["Rekrutmen", "mitra"], ["Asuransi", undefined]]);
    for (const d of ["coach", "form2"]) expect(butuhRagu({ ...h, data: { ...h.data, butuh_dicek: d } })).toEqual([]);
    // Kalimat form versi 24 Des siang masih sering salah paham, jadi tetap diperiksa.
    expect(butuhRagu({ ...h, data: { ...h.data, butuh_dicek: "form" } })).toHaveLength(2);
  });
  it("perusahaan outing yang menulis rekrutmen ditandai, kecuali timnya besar", () => {
    const outing = o("Hastomo", { subIndustri: "Event organizer", produk: "Outing perusahaan", data: { butuh: ["Rekrutmen", "Logistik"] } });
    expect(butuhRagu(outing).map((x) => x.item)).toEqual(["Rekrutmen"]);
    expect(butuhRagu({ ...outing, data: { ...outing.data, tim: "Lebih dari 100" } })).toEqual([]);
    expect(terapkanButuh(outing, { Rekrutmen: "hapus" })).toEqual({ mitraSearah: null, butuh: ["Logistik"] });
  });
  it("memilih bidangnya sendiri disarankan dihapus, walaupun juga ditulis sebagai mitra", () => {
    const x = o("Joni", { subIndustri: "Furnitur", mitraSearah: "Furnitur", data: { butuh: ["Furnitur & interior"] } });
    expect(butuhRagu(x)).toMatchObject([{ item: "Furnitur & interior", saran: "hapus" }]);
  });
  it("yang juga mitra tidak dijadikan bukti kebutuhan sebelum dicek", () => {
    const r = o("Rina", { subIndustri: "Rekrutmen", produk: "Rekrutmen" });
    const kebutuhan = (b: ProfilCocok) => cariBukti(r, b).some((x) => x.jalur === "kebutuhan");
    expect(kebutuhan(h)).toBe(false);
    expect(kebutuhan({ ...h, data: { ...h.data, butuh_dicek: "coach" } })).toBe(true);
  });
  it("menerapkan keputusan tanpa menghapus isian lain", () => {
    expect(terapkanButuh(h, { Rekrutmen: "mitra", Asuransi: "keduanya" })).toEqual({ mitraSearah: "Rekrutmen, Asuransi", butuh: ["Percetakan", "Asuransi"] });
  });
});
