import { describe, expect, it } from "vitest";
import { gcalUrl, umpanIcs } from "@/lib/kalender";

const a = { id: "x1", nama: "Andi Gunawan", mulai: new Date("2026-12-22T03:00:00Z"), tempat: "Zoom, kantor", agenda: "Bahas simpul; referral" };

describe("kalender", () => {
  it("tautan Google Calendar berisi judul, waktu UTC, tempat dan agenda", () => {
    const u = new URL(gcalUrl(a));
    expect(u.searchParams.get("text")).toBe("121 · Andi Gunawan");
    expect(u.searchParams.get("dates")).toBe("20261222T030000Z/20261222T040000Z");
    expect(u.searchParams.get("location")).toBe("Zoom, kantor");
  });
  it("umpan ICS valid dan menghindari karakter khusus", () => {
    const ics = umpanIcs([a], new Date("2026-12-21T00:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics).toContain("UID:x1@simpul");
    expect(ics).toContain("DTSTART:20261222T030000Z");
    expect(ics).toContain("LOCATION:Zoom\\, kantor");
    expect(ics).toContain("DESCRIPTION:Agenda: Bahas simpul\\; referral");
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
  });
});
