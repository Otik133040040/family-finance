import { describe, expect, it } from "vitest";

import { allocationSchema, saveBudgetsSchema } from "./budget";

const categoryId = "3f8c1f7e-2b7a-4c55-9a41-0d9f6d2a1b10";

describe("allocationSchema", () => {
  it("wajib total 100 dan bilangan bulat 0–100", () => {
    expect(
      allocationSchema.safeParse({
        kebutuhan: 50,
        tabungan: 20,
        investasi: 20,
        keinginan: 10,
      }).success,
    ).toBe(true);
    expect(
      allocationSchema.safeParse({
        kebutuhan: 50,
        tabungan: 20,
        investasi: 20,
        keinginan: 9,
      }).success,
    ).toBe(false);
    expect(
      allocationSchema.safeParse({
        kebutuhan: 110,
        tabungan: -10,
        investasi: 0,
        keinginan: 0,
      }).success,
    ).toBe(false);
    expect(
      allocationSchema.safeParse({
        kebutuhan: 50.5,
        tabungan: 19.5,
        investasi: 20,
        keinginan: 10,
      }).success,
    ).toBe(false);
  });
});

describe("saveBudgetsSchema", () => {
  it("menolak bulan salah, nominal negatif, dan kategori ganda", () => {
    const item = { categoryId, amount: 100_000 };
    expect(
      saveBudgetsSchema.safeParse({ month: "2026-12", items: [item] }).success,
    ).toBe(true);
    expect(
      saveBudgetsSchema.safeParse({ month: "2026-13", items: [item] }).success,
    ).toBe(false);
    expect(
      saveBudgetsSchema.safeParse({
        month: "2026-12",
        items: [{ categoryId, amount: -1 }],
      }).success,
    ).toBe(false);
    expect(
      saveBudgetsSchema.safeParse({ month: "2026-12", items: [item, item] })
        .success,
    ).toBe(false);
  });
});
