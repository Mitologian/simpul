import { describe, expect, it } from "vitest";
import { FORM_PEMBELI, KOLOM_PEMBELI, barisPembeli, penyediaCocok, ringkasKebutuhan } from "@/lib/pembeli-dasar";
import { bankUntuk, daftarPertanyaan, jawabanKeProfil } from "@/lib/form";

const net = [
  { id: "1", nama: "Rina", bisnis: "Rina Training", industri: "SDM & pengembangan", subIndustri: "Training" },
  { id: "2", nama: "Joko", bisnis: "Joko Rekrut", industri: "SDM & pengembangan", subIndustri: "Rekrutmen" },
  { id: "3", nama: "Sari", bisnis: "Sari Kafe", industri: "F&B", subIndustri: "Kafe" },
];

describe("pool pembeli", () => {
  it("form pendek, kontak pertama dan izin terakhir", () => {
    const q = daftarPertanyaan(bankUntuk(FORM_PEMBELI), {});
    expect(q.length).toBeLessThanOrEqual(12);
    expect(q[0].kunci).toBe("kontak");
    expect(q.at(-1)?.kunci).toBe("izin");
    expect(q.map((x) => x.kunci)).toEqual(expect.arrayContaining(["sedang", "rutin", "akan"]));
  });
  it("menyimpan jawaban ke baris pembeli, perusahaan dari kolom bisnis", () => {
    const h = jawabanKeProfil(bankUntuk(FORM_PEMBELI), {
      kontak: { nama: "Dewi", wa: "081234567890", email: "dewi@pt.id", bisnis: "PT Maju" },
      jabatan: "HRD atau L&D", industri: "Teknologi", sedang: ["Training dan pengembangan SDM"], izin: ["Kebutuhan saya boleh disampaikan ke penyedia yang cocok"],
    }, [...KOLOM_PEMBELI]);
    const b = barisPembeli(h);
    expect(h.galat).toEqual([]);
    expect(b).toMatchObject({ nama: "Dewi", perusahaan: "PT Maju", jabatan: "HRD atau L&D", industri: "Teknologi" });
    expect(b.data.sedang).toEqual(["Training dan pengembangan SDM"]);
  });
  it("mencocokkan kebutuhan ke penyedia di Network", () => {
    const r = penyediaCocok({ sedang: ["Training dan pengembangan SDM"], akan: ["Rekrutmen"] }, net);
    expect(r.map((x) => x.p.nama)).toEqual(["Rina", "Joko"]);
    expect(penyediaCocok({ sedang: ["Katering dan F&B"] }, net).map((x) => x.p.nama)).toEqual(["Sari"]);
    expect(penyediaCocok({}, net)).toEqual([]);
  });
  it("ringkas kebutuhan", () => {
    expect(ringkasKebutuhan({ sedang: ["Rekrutmen"] })).toBe("Sedang cari: Rekrutmen");
    expect(ringkasKebutuhan({})).toBe("Kebutuhan belum diisi");
  });
});

import { pesanKenalkan } from "@/lib/pembeli-dasar";
describe("pesan kenalkan", () => {
  it("pembeli dulu, tanpa kontak dan tanpa harga", () => {
    const t = pesanKenalkan({ nama: "Dewi Lestari" }, { nama: "Rina Wati", bisnis: "Rina Training", subIndustri: "Training" }, "Training dan pengembangan SDM");
    expect(t).toContain("Halo Dewi");
    expect(t).toContain("Rina dari Rina Training di bidang training");
    expect(t).not.toMatch(/Rp|fee|komisi|08\d/i);
  });
  it("penyedia cocok membawa kebutuhan dan skor", () => {
    const r = penyediaCocok({ sedang: ["Rekrutmen"] }, net);
    expect(r[0]).toMatchObject({ kebutuhan: "Rekrutmen", skor: 35 });
  });
});

import { type Pertanyaan } from "@/lib/form";
describe("form BNI dan izin", () => {
  const region: Pertanyaan = { kunci: "region", teks: "Region", tipe: "pilihan", opsi: ["Bali", "Bandung"], syarat: {}, kolomProfil: null, urutan: 11 };
  const chapter: Pertanyaan = { kunci: "chapter", teks: "Chapter", tipe: "pilihan", opsi: [], syarat: { opsiDari: "region", peta: { Bali: ["Sanur"], Bandung: ["Braga", "Dago"] }, tetapAda: true }, kolomProfil: null, urutan: 11.5 };
  it("chapter hanya dari region terpilih, tetap ada untuk region baru", () => {
    expect(daftarPertanyaan([region, chapter], { region: "Bandung" })[1].opsi).toEqual(["Braga", "Dago"]);
    expect(daftarPertanyaan([region, chapter], { region: "Medan" })[1].opsi).toEqual([]);
    expect(daftarPertanyaan([region, chapter], {})[1].kunci).toBe("chapter");
  });
  it("satu centang izin menyetujui semua bagian", () => {
    const izin: Pertanyaan = { kunci: "izin", teks: "Izin", tipe: "izin", opsi: ["A", "B"], syarat: {}, kolomProfil: null, urutan: 200 };
    const h = jawabanKeProfil([izin], { izin: true }, []);
    expect(h.galat).toEqual([]);
    expect(h.izinBagikan).toEqual(["A", "B"]);
    expect(jawabanKeProfil([izin], { izin: false }, []).galat.length).toBe(1);
  });
});
