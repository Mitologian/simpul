import { describe, expect, it } from "vitest";
import { teksDocxXml } from "@/lib/baca-file";

describe("teksDocxXml", () => {
  it("paragraf jadi baris, entitas didekode, sel tabel dipisah tab", () => {
    const xml = `<w:body><w:p><w:r><w:t>Rina &amp; Budi</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>A</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>B</w:t></w:r></w:p></w:tc></w:tr></w:tbl><w:p><w:r><w:t>baris&#x21;</w:t><w:br/><w:t>dua</w:t></w:r></w:p></w:body>`;
    expect(teksDocxXml(xml)).toBe("Rina & Budi\nA\tB\nbaris!\ndua");
  });
});
