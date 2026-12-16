import { describe, expect, it } from "vitest";

import { expenseShareOfIncome, insight, monthSummary, netWorthChange, sumByCategory, topCategories } from "./dashboard";

const cat = (id: string, amount: number) => ({ id, name: id, color: null, amount });

describe("perhitungan Beranda", () => {
  it("ringkasan bulan, sisa boleh negatif", () => {
    expect(monthSummary({ income: 100, expense: 250 })).toEqual({ income: 100, expense: 250, balance: -150 });
    expect(monthSummary(undefined)).toEqual({ income: 0, expense: 0, balance: 0 });
  });

  it("perubahan kekayaan: tanpa persen bila sebelumnya ≤ 0", () => {
    expect(netWorthChange(110, 100)).toEqual({ amount: 10, percent: 10 });
    expect(netWorthChange(50, 0)).toEqual({ amount: 50, percent: null });
    expect(netWorthChange(-10, -20)).toEqual({ amount: 10, percent: null });
  });

  it("porsi pengeluaran: null bila pemasukan 0", () => {
    expect(expenseShareOfIncome(200, 121)).toBe(60.5);
    expect(expenseShareOfIncome(0, 100)).toBeNull();
  });

  it("5 kategori teratas + sisanya", () => {
    const rows = ["a", "b", "c", "d", "e", "f", "g"].map((id, i) => ({
      category: { id, name: id, color: null },
      amount: 700 - i * 100,
    }));
    const { total, slices } = topCategories(sumByCategory([...rows, { category: null, amount: 5 }]));
    expect(total).toBe(2800);
    expect(slices.map((s) => s.id)).toEqual(["a", "b", "c", "d", "e", "other"]);
    expect(slices.at(-1)!.amount).toBe(300);
    expect(topCategories([])).toEqual({ total: 0, slices: [] });
  });

  it("insight: kenaikan persen terbesar, minimal Rp100.000, abaikan bulan lalu Rp0", () => {
    const previous = [cat("makan", 1_000_000), cat("bensin", 200_000), cat("kecil", 10_000)];
    const current = [cat("makan", 1_300_000), cat("bensin", 320_000), cat("kecil", 90_000), cat("baru", 5_000_000)];
    expect(insight(current, previous)).toEqual({ name: "bensin", percent: 60 });
    expect(insight([cat("makan", 500_000)], previous)).toBeNull();
    expect(insight(current, [])).toBeNull();
  });
});
