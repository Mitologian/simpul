import { describe, expect, it } from "vitest";
import { adaGalat, kabarSelesai } from "@/lib/umpan-dasar";

describe("kabar sesudah tombol", () => {
  it("memilih kalimat dari label", () => {
    expect(kabarSelesai({ label: "Simpan dan tes" })).toBe("Tersimpan");
    expect(kabarSelesai({ label: "Setuju, siapkan pesan" })).toBe("Disetujui");
    expect(kabarSelesai({ label: "Rapikan data impor" })).toBe("Data dirapikan");
    expect(kabarSelesai({ label: "Ganti link (yang lama mati)" })).toBe("Link diganti");
    expect(kabarSelesai({ label: "Sudah" })).toBe("Berhasil");
  });
  it("diam untuk tombol yang jawabannya langsung tampil, dan memakai data-kabar kalau ada", () => {
    expect(kabarSelesai({ label: "Kirim" })).toBe("");
    expect(kabarSelesai({ label: "Simpan", khusus: "" })).toBe("");
    expect(kabarSelesai({ label: "Bukan prioritas", alasan: true })).toBe("Dilewati");
  });
  it("tidak mengaku berhasil kalau aksinya menolak", () => {
    expect(adaGalat('1:{"ok":false,"galat":["x"]}', null)).toBe(true);
    for (const t of ["/network/baru?galat=1;push", "/pengaturan?gcal=salah;push", "/pengaturan?gcal=gagal;push", "/pengaturan?impor=kosong;push", "/pengaturan?impor=gagal%3Ax;push", "/pengaturan?minggu=AI%20belum;push", "/simpul?cari=0:3:habis;push"]) expect(adaGalat("", t), t).toBe(true);
    for (const t of [null, "/pengaturan?minggu=ok;push", "/pengaturan?impor=ok%3A1%3A2;push", "/simpul?cari=2:9;push", "/pengaturan?brief=1;push"]) expect(adaGalat('1:{"ok":true}', t), String(t)).toBe(false);
  });
});
