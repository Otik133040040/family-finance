import { describe, expect, it } from "vitest";

import { totalsByKind, zakatFitrah, zakatMaal } from "./zakat";

describe("zakatMaal", () => {
  const price = 1_000_000; // nisab 85 jt

  it("di bawah nisab tidak wajib; tepat dan di atas nisab 2,5%", () => {
    expect(zakatMaal(84_999_999, 0, price)).toMatchObject({ obliged: false, zakat: 0, nisab: 85_000_000 });
    expect(zakatMaal(85_000_000, 0, price)).toMatchObject({ obliged: true, zakat: 2_125_000 });
    expect(zakatMaal(100_000_001, 0, price).zakat).toBe(2_500_001);
  });

  it("utang jatuh tempo mengurangi harta", () => {
    expect(zakatMaal(100_000_000, 20_000_000, price)).toMatchObject({ base: 80_000_000, obliged: false });
    expect(zakatMaal(10, 20, price).base).toBe(0);
  });

  it("tanpa harga emas tidak bisa dihitung", () => {
    expect(zakatMaal(1_000_000_000, 0, 0).obliged).toBe(false);
  });
});

describe("fitrah & total", () => {
  it("jiwa × nominal", () => {
    expect(zakatFitrah(4, 45_000)).toBe(180_000);
    expect(zakatFitrah(-1, 45_000)).toBe(0);
  });

  it("total per tahun per jenis", () => {
    const records = [
      { kind: "maal" as const, amount: 100, date: "2026-03-01" },
      { kind: "infak" as const, amount: 50, date: "2026-12-31" },
      { kind: "infak" as const, amount: 9, date: "2025-12-31" },
    ];
    expect(totalsByKind(records, "2026")).toEqual({ totals: { maal: 100, fitrah: 0, sedekah: 0, infak: 50 }, total: 150 });
  });
});
