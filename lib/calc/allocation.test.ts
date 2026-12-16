import { describe, expect, it } from "vitest";

import {
  DEFAULT_ALLOCATION,
  envelopes,
  parseAllocation,
  type AllocationEntry,
} from "./allocation";

const transfer = (
  amount: number,
  fromType: string,
  toType: string,
): AllocationEntry => ({
  type: "transfer",
  amount,
  fromType,
  toType,
});

describe("envelopes", () => {
  it("menghitung alokasi, terpakai, dan sisa per bucket", () => {
    const result = envelopes(10_000_000, DEFAULT_ALLOCATION, [
      { type: "expense", amount: 6_000_000, bucket: "kebutuhan" },
      { type: "expense", amount: 100_000, bucket: null },
      { type: "expense", amount: 250_000, bucket: "tabungan" },
      transfer(500_000, "bank", "savings"),
      transfer(700_000, "cash", "investment"),
      transfer(900_000, "savings", "investment"),
      transfer(300_000, "savings", "bank"),
      transfer(200_000, "bank", "cash"),
    ]);
    expect(
      result.map((e) => [e.bucket, e.allocated, e.used, e.remaining]),
    ).toEqual([
      ["kebutuhan", 5_000_000, 6_000_000, -1_000_000],
      ["tabungan", 2_000_000, 750_000, 1_250_000],
      ["investasi", 2_000_000, 700_000, 1_300_000],
      ["keinginan", 1_000_000, 0, 1_000_000],
    ]);
  });

  it("pemasukan 0 → alokasi 0", () => {
    const result = envelopes(0, DEFAULT_ALLOCATION, []);
    expect(result.every((e) => e.allocated === 0 && e.remaining === 0)).toBe(
      true,
    );
  });
});

describe("parseAllocation", () => {
  it("memakai default untuk bentuk yang tidak dikenal", () => {
    expect(parseAllocation(null)).toEqual(DEFAULT_ALLOCATION);
    expect(parseAllocation({ kebutuhan: 100 })).toEqual(DEFAULT_ALLOCATION);
    const custom = {
      kebutuhan: 40,
      tabungan: 30,
      investasi: 20,
      keinginan: 10,
    };
    expect(parseAllocation(custom)).toEqual(custom);
  });
});
