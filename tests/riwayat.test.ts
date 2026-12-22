import { describe, expect, it } from "vitest";
import { susunRiwayat } from "@/lib/riwayat-dasar";
import { alasanUntuk } from "@/lib/pesan-simpul";

const d = (t: string) => new Date(`${t}:00+07:00`);
type Masukan = Parameters<typeof susunRiwayat>[0];
const kosong: Masukan = { profil: { createdAt: d("2026-12-01T08:00"), sumber: "impor" }, sesi: [], jadwal: [], janji: [], referral: [], jejak: [], link: [], kenalan: [] };
const sesi = (id: string, tanggal: string, dibuat: string, sumber = "manual") => ({ id, tanggal, createdAt: d(dibuat), sumber, catatan: {}, nextStep: null }) as unknown as Masukan["sesi"][number];

describe("riwayat lengkap", () => {
  it("menggabungkan semua kejadian, terbaru dulu", () => {
    const r = susunRiwayat({ ...kosong,
      sesi: [sesi("2", "2026-12-20", "2026-12-20T15:00"), sesi("1", "2026-11-10", "2026-12-21T09:00")],
      janji: [{ id: "j", teks: "Kirim contoh", batas: "2026-12-23", sesiId: "2", selesaiAt: d("2026-12-22T10:00"), createdAt: d("2026-12-20T15:01") }],
      jejak: [{ id: "p", jenis: "peluang", judul: "Deal: Workshop", teks: "30 orang", refId: "x", createdAt: d("2026-12-22T19:00") }],
    });
    expect(r.map((x) => x.judul)).toEqual(["Deal: Workshop", "Janji selesai: Kirim contoh", "Janji: Kirim contoh", "121 ke-2", "Masuk ke Network", "121 ke-1"]);
  });
  it("jadwal impor tidak dobel, jadwal batal tercatat", () => {
    const j = { tempat: null, agenda: null, mulai: d("2026-12-28T10:00"), createdAt: d("2026-12-22T10:00"), batalAt: null, idLama: null };
    const r = susunRiwayat({ ...kosong, jadwal: [{ ...j, id: "a", idLama: "lama" }, { ...j, id: "b", batalAt: d("2026-12-23T10:00") }] });
    expect(r.filter((x) => x.jenis === "temu").map((x) => x.judul.split(":")[0])).toEqual(["Jadwal 121 dibatalkan", "121 dijadwalkan"]);
  });
});

describe("pesan perkenalan", () => {
  const a = { bisnis: "Lumina", industri: "Interior", subIndustri: "Pencahayaan" }, b = { bisnis: "Ruang Rupa", industri: "Interior", subIndustri: null };
  it("tiap pihak membaca tentang lawannya, bukan tentang dirinya", () => {
    for (const j of ["cocok_langsung", "sinyal_beli", "mitra_searah", "influencer", "jalur_hangat"]) {
      expect(alasanUntuk("a", j, a, b)).toContain("Ruang Rupa (Interior)");
      expect(alasanUntuk("a", j, a, b)).not.toContain("Lumina");
      expect(alasanUntuk("b", j, a, b)).toContain("Lumina (Pencahayaan)");
      expect(alasanUntuk("b", j, a, b)).not.toContain("Ruang Rupa");
    }
  });
});
