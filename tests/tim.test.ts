import { describe, expect, it } from "vitest";
import { susunPowerTeam } from "@/lib/power-team";
import { champion, geserHari } from "@/lib/rujukan";

const P = (id: string, sub: string, o: Record<string, unknown> = {}) => ({ id, nama: id, bisnis: id, industri: null, subIndustri: sub, produk: null, kenalCoach: true, klien: false, kedalaman: 2, data: {}, ...o });

describe("power team", () => {
  it("kelompok per situasi, minimal dua, buang yang tidak layak", () => {
    const t = susunPowerTeam([P("a", "Rekrutmen"), P("b", "Notaris"), P("c", "Event organizer"), P("d", "Software HR", { data: { layak: "Tidak" } }), P("e", "Kafe")]);
    const eksp = t.find((x) => x.kunci === "ekspansi");
    expect(eksp?.anggota.map((x) => x.id)).toEqual(["a", "b"]);
    expect(t.find((x) => x.kunci === "acara")).toBeUndefined();
  });
});

describe("champion", () => {
  it("urut dari jumlah, tingkat, dan yang jadi", () => {
    const c = champion([
      { profileId: "x", nama: "X", bisnis: "X", tingkat: 5, status: "jadi", tanggal: "2026-12-01" },
      { profileId: "y", nama: "Y", bisnis: "Y", tingkat: 1, status: "diproses", tanggal: "2026-12-02" },
      { profileId: "y", nama: "Y", bisnis: "Y", tingkat: null, status: "diproses", tanggal: "2026-12-03" },
    ]);
    expect(c[0].profileId).toBe("x");
    expect(c[1].jumlah).toBe(2);
    expect(geserHari("2026-12-21", -30)).toBe("2026-11-21");
  });
});
