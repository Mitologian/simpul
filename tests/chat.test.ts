import { describe, expect, it } from "vitest";
import { MAKS_CHAT, batasChat, jumlahLama, potongChat } from "@/lib/chat-dasar";

const kini = new Date("2026-12-23T03:00:00Z");
const jam = (n: number) => ({ n, createdAt: new Date(kini.getTime() - n * 3600_000) });

describe("chat yang tampil", () => {
  it("menyembunyikan yang lebih dari 24 jam dan yang sebelum Chat baru", () => {
    const b = [jam(1), jam(5), jam(30), jam(50)];
    expect(potongChat(b, batasChat(null, kini), 0)).toMatchObject({ tampil: [{ n: 5 }, { n: 1 }], adaLama: true });
    expect(potongChat(b, batasChat(jam(2).createdAt.toISOString(), kini), 0).tampil.map((x) => x.n)).toEqual([1]);
    expect(potongChat(b, batasChat(kini.toISOString(), kini), 0)).toMatchObject({ tampil: [], adaLama: true });
  });
  it("membuka chat lama bertahap dan membatasi jumlahnya", () => {
    const b = Array.from({ length: 30 }, (_, i) => jam(i / 10));
    expect(potongChat(b, batasChat(null, kini), 0).tampil).toHaveLength(MAKS_CHAT);
    expect(potongChat(b, batasChat(null, kini), 20)).toMatchObject({ adaLama: false });
    expect([jumlahLama(undefined), jumlahLama("20"), jumlahLama("-5"), jumlahLama("99999")]).toEqual([0, 20, 0, 200]);
  });
});
