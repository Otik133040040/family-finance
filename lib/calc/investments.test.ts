import { describe, expect, it } from "vitest";

import { formatQuantity, parseQuantity, returnPercent, summarizePortfolio } from "./investments";

describe("summarizePortfolio", () => {
  it("total, keuntungan, dan alokasi per jenis", () => {
    const summary = summarizePortfolio([
      { assetType: "saham", costBasis: 2_000_000, currentValue: 2_500_000 },
      { assetType: "reksa_dana", costBasis: 5_000_000, currentValue: 6_000_000 },
      { assetType: "saham", costBasis: 2_000_000, currentValue: 1_500_000 },
      { assetType: "emas", costBasis: 0, currentValue: 0 },
    ]);
    expect(summary).toMatchObject({ value: 10_000_000, cost: 9_000_000, gain: 1_000_000 });
    expect(summary.allocation.map((a) => [a.id, a.percent])).toEqual([
      ["reksa_dana", 60],
      ["saham", 40],
    ]);
  });

  it("portofolio kosong atau tanpa modal tidak membagi nol", () => {
    expect(summarizePortfolio([])).toMatchObject({ value: 0, gainPercent: null, allocation: [] });
    expect(returnPercent(100, 0)).toBeNull();
    expect(returnPercent(96_600, 100_000)).toBeCloseTo(-3.4);
  });
});

describe("jumlah unit", () => {
  it("membaca dan menulis gaya Indonesia", () => {
    expect(parseQuantity("11.420")).toBe(11420);
    expect(parseQuantity("7,2")).toBe(7.2);
    expect(parseQuantity("")).toBe(0);
    expect(parseQuantity("7.2")).toBeNull();
    expect(parseQuantity("-1")).toBeNull();
    expect(formatQuantity(11420)).toBe("11.420");
    expect(formatQuantity(7.2)).toBe("7,2");
  });
});
