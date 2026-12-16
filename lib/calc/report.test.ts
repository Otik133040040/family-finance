import { describe, expect, it } from "vitest";

import { byCategory, byMember, byMonth, byWallet, change, parsePeriod, totalsOf, type ReportRow } from "./report";

const now = new Date("2026-12-16T03:00:00Z");

const row = (over: Partial<ReportRow>): ReportRow => ({
  type: "expense",
  amount: 100,
  occurredAt: "2026-12-10T05:00:00Z",
  categoryId: "makan",
  categoryName: "Makan",
  categoryColor: "food",
  memberId: "budi",
  memberName: "Budi",
  walletId: "kas",
  walletName: "Kas",
  toWalletId: null,
  toWalletName: null,
  ...over,
});

describe("parsePeriod", () => {
  it("bulan berjalan sebagai default, tanpa periode berikutnya", () => {
    const p = parsePeriod({}, now);
    expect([p.kind, p.key, p.label, p.previous, p.next]).toEqual(["month", "2026-12", "Desember 2026", "bulan=2026-11", null]);
    expect(p.start.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(p.previousStart.toISOString()).toBe("2026-10-31T17:00:00.000Z");
  });

  it("menolak masa depan dan membaca laporan tahunan", () => {
    expect(parsePeriod({ bulan: "2027-03" }, now).key).toBe("2026-12");
    const y = parsePeriod({ periode: "tahun", tahun: "2025" }, now);
    expect([y.key, y.next]).toEqual(["2025", "periode=tahun&tahun=2026"]);
    expect(y.end.toISOString()).toBe("2025-12-31T17:00:00.000Z");
    expect(parsePeriod({ periode: "tahun", tahun: "2030" }, now).key).toBe("2026");
  });
});

describe("agregat", () => {
  const rows = [
    row({ amount: 300 }),
    row({ type: "income", amount: 1000, categoryId: "gaji", categoryName: "Gaji", memberId: "sari", memberName: "Sari" }),
    row({ type: "transfer", amount: 500, categoryId: null, toWalletId: "bca", toWalletName: "BCA" }),
  ];

  it("transfer tidak dihitung sebagai pemasukan/pengeluaran", () => {
    expect(totalsOf(rows)).toEqual({ income: 1000, expense: 300, balance: 700 });
    expect(byMember(rows).map((m) => [m.name, m.income, m.expense])).toEqual([["Budi", 0, 300], ["Sari", 1000, 0]]);
    expect(byWallet(rows)).toMatchObject([
      { name: "Kas", income: 1000, expense: 300, transferOut: 500 },
      { name: "BCA", transferIn: 500 },
    ]);
  });

  it("kategori dibandingkan dengan periode lalu", () => {
    const lines = byCategory(rows, [row({ amount: 200 }), row({ categoryId: "bensin", categoryName: "Bensin", amount: 50 })], "expense");
    expect(lines.map((l) => [l.name, l.amount, l.previous])).toEqual([["Makan", 300, 200], ["Bensin", 0, 50]]);
    expect(change(300, 200)).toEqual({ amount: 100, percent: 50 });
    expect(change(300, 0).percent).toBeNull();
    expect(change(100, -200).percent).toBe(150);
  });

  it("per bulan memakai tanggal WIB", () => {
    const months = byMonth([row({ occurredAt: "2026-11-30T17:30:00Z" })], "2026");
    expect(months[11].expense).toBe(100);
    expect(months[10].expense).toBe(0);
  });
});
