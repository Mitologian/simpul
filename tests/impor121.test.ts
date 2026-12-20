import { describe, it, expect } from "vitest";
import { petakanProfil, petakanSesi, petakanReferral, petakanJadwal, type Data121 } from "../src/lib/impor121";

const data: Data121 = {
  sessions: [
    { id: "s1", pid: "p_a", name: "Sari Kusuma", date: "2026-10-01", depth: "1", bname: "", bisnis: "Desain interior kafe", cat: "Interior", wa: "0812", next: "Kirim portofolio" },
    { id: "s2", pid: "p_a", name: "Sari Kusuma", date: "2026-11-12", depth: "2", bname: "Ruang Rupa Studio", bisnis: "", sphere: "Kontraktor", notes: "Bagus" },
    { id: "s3", pid: "p_b", name: "Budi", date: "2026-11-01", deleted: "1" },
    { id: "s4", pid: "p_c", name: "Tommy", date: "bukan tanggal" },
  ],
  referrals: [{ id: "r1", pid: "p_a", date: "2026-11-02", dir: "in", desc: "", status: "jadi", value: "45.000.000" }],
  schedule: [
    { id: "c1", pid: "p_a", start: "2026-12-22T10:00", place: "Zoom", status: "planned", eventId: "ev1" },
    { id: "c2", pid: "p_a", start: "2026-12-01T10:00", status: "cancelled" },
  ],
};

describe("impor 121 Notebook", () => {
  it("menggabungkan sesi per orang, isian terbaru menang", () => {
    const p = petakanProfil(data);
    const sari = p.find((x) => x.idLama === "p_a")!;
    expect(sari.bisnis).toBe("Ruang Rupa Studio");
    expect(sari.produk).toBe("Desain interior kafe");
    expect(sari.kedalaman).toBe(2);
    expect(sari.mitraSearah).toBe("Kontraktor");
    expect(p.some((x) => x.idLama === "p_b")).toBe(false); // baris terhapus dilewati
  });
  it("sesi tanpa tanggal valid dilewati", () => {
    const s = petakanSesi(data);
    expect(s.map((x) => x.idLama)).toEqual(["s1", "s2"]);
    expect(s[0].nextStep).toBe("Kirim portofolio");
    expect(s[1].catatan.notes).toBe("Bagus");
  });
  it("referral dan jadwal", () => {
    const r = petakanReferral(data)[0];
    expect(r).toMatchObject({ arah: "masuk", nilai: 45000000, deskripsi: "Dapat referral" });
    const j = petakanJadwal(data);
    expect(j[0]).toMatchObject({ mulai: "2026-12-22T10:00:00+07:00", gcalEventId: "ev1", batal: false });
    expect(j[1].batal).toBe(true);
  });
});
