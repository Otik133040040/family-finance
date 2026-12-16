import { describe, expect, it } from "vitest";

import { goalPercent, monthsLeft, savingSuggestion } from "./goals";

const today = "2026-12-16";

describe("savingSuggestion", () => {
  it("membagi kekurangan per bulan dan membulatkan ke atas ke Rp25.000", () => {
    expect(savingSuggestion(60_000_000, 45_000_000, today, "2027-12-16")).toEqual({ amount: 1_250_000, lump: false });
    expect(savingSuggestion(10_000_000, 6_850_000, today, "2027-06-30")).toEqual({ amount: 525_000, lump: false });
    expect(savingSuggestion(1_000_001, 1, today, "2027-01-16")).toEqual({ amount: 1_000_000, lump: false });
  });

  it("tanggal lewat atau kurang dari sebulan: kekurangan sekaligus", () => {
    expect(savingSuggestion(100, 40, today, "2026-01-01")).toEqual({ amount: 60, lump: true });
    expect(savingSuggestion(100, 40, today, "2027-01-15")).toEqual({ amount: 60, lump: true });
  });

  it("sudah tercapai", () => {
    expect(savingSuggestion(100, 100, today, "2027-12-01")).toBeNull();
    expect(savingSuggestion(100, 150, today, "2027-12-01")).toBeNull();
  });
});

describe("monthsLeft & goalPercent", () => {
  it("menghitung bulan penuh dan persen", () => {
    expect(monthsLeft(today, "2027-01-16")).toBe(1);
    expect(monthsLeft(today, "2027-01-15")).toBe(0);
    expect(goalPercent(3, 2)).toBe(66);
    expect(goalPercent(1000, 999)).toBe(99);
    expect(goalPercent(100, 200)).toBe(100);
  });
});
