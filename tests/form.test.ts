import { describe, expect, it } from "vitest";
import { FORM_DASAR, MAKS_PERTANYAAN, bankUntuk, daftarPertanyaan, jawabanKeProfil, type Pertanyaan } from "@/lib/form";

const kunci = (q: Pertanyaan[]) => q.map((x) => x.kunci);

describe("form adaptif", () => {
  it("form dasar untuk bukan klien tanpa pertanyaan klien, maksimal 20", () => {
    const q = daftarPertanyaan(bankUntuk(FORM_DASAR), {});
    expect(kunci(q)).not.toContain("fee");
    expect(kunci(q)).not.toContain("sub"); // belum pilih bidang
    expect(q.at(-1)?.kunci).toBe("izin");
    const klien = daftarPertanyaan(bankUntuk(FORM_DASAR, { klien: true }), { industri: "SDM & pengembangan", sub: "Training", b2: "B2B" });
    expect(klien.length).toBeLessThanOrEqual(MAKS_PERTANYAAN);
    expect(kunci(klien)).not.toContain("fee"); // fee dijeda (FEE_AKTIF = false)
    expect(klien.at(-1)?.kunci).toBe("izin");
  });

  it("jawaban menentukan pilihan berikutnya", () => {
    const bank = bankUntuk(FORM_DASAR);
    const q = daftarPertanyaan(bank, { industri: "SDM & pengembangan", sub: "Training" });
    expect(q.find((x) => x.kunci === "sub")?.opsi).toContain("Training");
    expect(q.find((x) => x.kunci === "fokus")?.opsi).toEqual(["Leadership", "Communication", "Service excellence", "Sales", "Hard skill"]);
    // Sub tanpa fokus: pertanyaan fokus dilewati
    expect(kunci(daftarPertanyaan(bank, { industri: "Logistik", sub: "Gudang" }))).not.toContain("fokus");
    // Pengambil keputusan hanya untuk B2B
    expect(kunci(daftarPertanyaan(bank, { b2: "B2C" }))).not.toContain("pemutus");
    expect(kunci(daftarPertanyaan(bank, { b2: "Keduanya" }))).toContain("pemutus");
  });

  it("pertanyaan data yang kosong ikut ditanyakan, yang sudah ada tidak", () => {
    const q = kunci(bankUntuk(FORM_DASAR, { kolom: ["wilayah"], dataAda: ["butuh", "good"] }));
    expect(q).toContain("kenal");
    expect(q).toContain("sinyal");
    expect(q).not.toContain("butuh");
    expect(q).not.toContain("good");
    expect(q).not.toContain("fokus"); // turunan tanpa induk
  });

  it("batas 20: cadangan dibuang dulu, izin tetap", () => {
    const q = kunci(daftarPertanyaan(bankUntuk(FORM_DASAR), { b2: "B2B", cari: ["Klien"], industri: "SDM & pengembangan", sub: "Training" }));
    expect(q.length).toBeLessThanOrEqual(MAKS_PERTANYAAN);
    expect(q).not.toContain("tim");
    expect(q).toContain("butuh");
    expect(q.at(-1)).toBe("izin");
  });

  it("pintu 121 hanya menanyakan kolom kosong, turunan ikut, izin selalu ada", () => {
    const q = bankUntuk(FORM_DASAR, { kolom: ["industri", "wilayah"] });
    expect(kunci(q)).toEqual(["industri", "sub", "fokus", "wilayah", "izin"]);
  });

  it("jawaban diubah jadi kolom profil dan data, jawaban sendiri diterima", () => {
    const bank = bankUntuk(FORM_DASAR);
    const h = jawabanKeProfil(bank, {
      kontak: { nama: " Rina ", wa: "0812 3456 7890", email: "salah", bisnis: "Lumina" },
      industri: "Interior & properti",
      sub: "Pencahayaan",
      b2: "B2B",
      pembeli: ["Hotel", "F&B", " Galangan  kapal "],
      wilayah: ["Bali"],
      b2x: "abaikan",
      urgensi: "Besok", // swipe hanya terima opsi
      mitra: ["Kontraktor", "Desain interior"],
      butuh: ["Logistik", "Jasa foto"],
      izin: ["Produk dan layanan", "Wilayah"],
    });
    expect(h.profil).toMatchObject({ nama: "Rina", wa: "0812 3456 7890", bisnis: "Lumina", industri: "Interior & properti", subIndustri: "Pencahayaan", b2: "B2B", pembeliIdeal: "Hotel, F&B, Galangan kapal", wilayah: "Bali", mitraSearah: "Kontraktor, Desain interior" });
    expect(h.profil.urgensi).toBeUndefined();
    expect(h.profil.email).toBeUndefined();
    expect(h.galat).toContain("Format email belum benar");
    expect(h.data).toEqual({ butuh: ["Logistik", "Jasa foto"] });
    expect(h.izin).toBe(true);
    expect(h.izinBagikan).toEqual(["Produk dan layanan", "Wilayah"]);
  });

  it("tanpa izin ditolak", () => {
    const h = jawabanKeProfil(bankUntuk(FORM_DASAR), { produk: "Lampu" });
    expect(h.izin).toBe(false);
    expect(h.galat).toContain("Izin data wajib dicentang");
  });
});
