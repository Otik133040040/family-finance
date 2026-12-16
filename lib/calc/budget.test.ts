import { describe, expect, it } from "vitest";

import { budgetRows, budgetStatus, type BudgetCategory } from "./budget";

const category = (id: string): BudgetCategory => ({
  id,
  name: id,
  icon: "x",
  color: null,
  isArchived: false,
});

describe("budgetStatus", () => {
  it("menentukan level di batas 80% dan 100%", () => {
    expect(budgetStatus(799, 1000).level).toBe("normal");
    expect(budgetStatus(800, 1000).level).toBe("near");
    expect(budgetStatus(999, 1000)).toEqual({
      percent: 99,
      level: "near",
      remaining: 1,
    });
    expect(budgetStatus(1000, 1000).level).toBe("over");
    expect(budgetStatus(3_960_000, 3_500_000)).toEqual({
      percent: 113,
      level: "over",
      remaining: -460_000,
    });
  });

  it("tidak membulatkan 99,6% menjadi 100%", () => {
    expect(budgetStatus(996, 1000).percent).toBe(99);
  });
});

describe("budgetRows", () => {
  it("mengurutkan persen tertinggi dulu, lalu yang belum punya anggaran", () => {
    const rows = budgetRows(
      ["a", "b", "c", "d", "e"].map(category),
      new Map([
        ["a", 1000],
        ["b", 1000],
        ["e", 0],
      ]),
      new Map([
        ["a", 100],
        ["b", 900],
        ["c", 50],
        ["e", 70],
      ]),
    );
    expect(rows.map((r) => r.id)).toEqual(["b", "a", "e", "c"]);
    // Anggaran Rp0 diperlakukan sebagai belum ada anggaran.
    expect(rows[2]).toMatchObject({ amount: null, status: null, spent: 70 });
  });
});
