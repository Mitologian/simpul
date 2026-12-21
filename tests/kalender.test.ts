import { describe, expect, it } from "vitest";
import { gcalUrl } from "@/lib/kalender";

const a = { id: "x1", nama: "Andi Gunawan", mulai: new Date("2026-12-22T03:00:00Z"), tempat: "Zoom, kantor", agenda: "Bahas simpul; referral" };

describe("kalender", () => {
  it("tautan Google Calendar berisi judul, waktu UTC, tempat dan agenda", () => {
    const u = new URL(gcalUrl(a));
    expect(u.searchParams.get("text")).toBe("121 · Andi Gunawan");
    expect(u.searchParams.get("dates")).toBe("20261222T030000Z/20261222T040000Z");
    expect(u.searchParams.get("location")).toBe("Zoom, kantor");
  });
});
