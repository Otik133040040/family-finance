import { describe, expect, it } from "vitest";

import { groupByDay, ilikeValue, subtitleOf, titleOf, walletEffect, type TransactionItem } from "./transactions";

const make = (over: Partial<TransactionItem>): TransactionItem => ({
  id: "1",
  type: "expense",
  amount: 100,
  occurredAt: "2026-12-14T05:00:00Z",
  note: null,
  walletName: "BCA",
  toWalletName: null,
  categoryName: "Makan",
  categoryIcon: null,
  categoryColor: null,
  memberName: "Budi",
  ...over,
});

describe("daftar transaksi", () => {
  it("keterangan dan subjudul", () => {
    expect(titleOf(make({}))).toBe("Makan");
    expect(titleOf(make({ note: "Soto" }))).toBe("Soto");
    const transfer = make({ type: "transfer", toWalletName: "GoPay", categoryName: null });
    expect(titleOf(transfer)).toBe("BCA → GoPay");
    expect(subtitleOf(transfer, "09:00")).toBe("Budi · 09:00");
    expect(subtitleOf({ ...transfer, note: "Top up" }, "09:00")).toBe("BCA → GoPay · Budi · 09:00");
    expect(subtitleOf(make({ memberName: null }), "09:00")).toBe("BCA · — · 09:00");
  });

  it("kelompok per hari WIB dengan total tanpa transfer", () => {
    const groups = groupByDay([
      make({ occurredAt: "2026-12-14T17:30:00Z", type: "income", amount: 500 }), // 15 Des 00:30 WIB
      make({ occurredAt: "2026-12-14T16:00:00Z" }),
      make({ occurredAt: "2026-12-14T02:00:00Z", type: "transfer" }),
    ]);
    expect(groups.map((g) => [g.date, g.items.length, g.net])).toEqual([
      ["2026-12-15", 1, 500],
      ["2026-12-14", 2, -100],
    ]);
  });

  it("pengaruh pada saldo dompet", () => {
    const t = { type: "transfer" as const, amount: 10, walletId: "a", toWalletId: "b" };
    expect([walletEffect(t, "a"), walletEffect(t, "b"), walletEffect(t, "c")]).toEqual([-10, 10, 0]);
  });

  it("escape kata pencarian", () => {
    expect(ilikeValue("soto")).toBe('"%soto%"');
    expect(ilikeValue('50% "a",b)')).toBe('"%50\\\\% \\"a\\",b)%"');
  });
});
