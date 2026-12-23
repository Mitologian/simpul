import { describe, expect, it } from "vitest";
import { batasLabel, batasLencana, tandai } from "@/lib/dilihat-dasar";

const t = (jam: string) => new Date(`2026-12-23T${jam}:00Z`);

describe("penanda baru di Simpul", () => {
  it("yang belum pernah dibuka hanya menghitung sehari terakhir", () => {
    expect(batasLencana({}, "network", t("08:00")).toISOString()).toBe("2026-12-22T08:00:00.000Z");
  });
  it("membuka tab menghapus angka, tetapi label Baru tetap ada selama kunjungan itu", () => {
    const d = tandai({}, "network", t("08:00"));
    expect(batasLencana(d, "network", t("08:05"))).toEqual(t("08:00"));
    expect(batasLabel(d, "network", t("08:05")).toISOString()).toBe("2026-12-22T08:00:00.000Z");
    const lagi = tandai(d, "network", t("08:10"));
    expect(batasLabel(lagi, "network", t("08:15")).toISOString()).toBe("2026-12-22T08:00:00.000Z");
  });
  it("kunjungan berikutnya hanya melabeli yang masuk sejak kunjungan lalu", () => {
    const d = tandai({}, "network", t("08:00"));
    expect(batasLabel(d, "network", t("10:00"))).toEqual(t("08:00"));
  });
  it("tab lain tidak ikut terhapus", () => {
    const d = tandai({}, "network", t("08:00"));
    expect(d.coach).toBeUndefined();
  });
});
