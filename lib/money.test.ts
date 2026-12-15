import { describe, expect, it } from "vitest";
import {
  MAX_AMOUNT,
  amountSchema,
  nonNegativeAmountSchema,
  parseAmountInput,
  signedAmountSchema,
} from "@/lib/money";

describe("amountSchema (PRD §7.1, F4)", () => {
  it("menerima bilangan bulat 1 … Rp999.999.999.999", () => {
    expect(amountSchema.safeParse(1).success).toBe(true);
    expect(amountSchema.safeParse(MAX_AMOUNT).success).toBe(true);
  });

  it("menolak 0, negatif, desimal, dan di atas batas dengan pesan Indonesia", () => {
    expect(amountSchema.safeParse(0).error?.issues[0].message).toBe("Nominal harus lebih dari Rp0");
    expect(amountSchema.safeParse(-5).success).toBe(false);
    expect(amountSchema.safeParse(10.5).error?.issues[0].message).toBe("Nominal harus bilangan bulat");
    expect(amountSchema.safeParse(MAX_AMOUNT + 1).error?.issues[0].message).toBe(
      "Nominal maksimal Rp999.999.999.999",
    );
    expect(amountSchema.safeParse("1000").success).toBe(false);
  });

  it("batas sama dengan check constraint database", () => {
    expect(MAX_AMOUNT).toBe(999_999_999_999);
    expect(Number.isSafeInteger(MAX_AMOUNT)).toBe(true);
  });
});

describe("skema nominal lain", () => {
  it("nonNegative menerima 0 (anggaran)", () => {
    expect(nonNegativeAmountSchema.safeParse(0).success).toBe(true);
    expect(nonNegativeAmountSchema.safeParse(-1).success).toBe(false);
  });

  it("signed menerima saldo awal negatif dalam batas", () => {
    expect(signedAmountSchema.safeParse(-500_000).success).toBe(true);
    expect(signedAmountSchema.safeParse(-MAX_AMOUNT - 1).success).toBe(false);
  });
});

describe("parseAmountInput", () => {
  it("membaca teks berformat Rupiah", () => {
    expect(parseAmountInput("Rp1.500.000")).toBe(1_500_000);
    expect(parseAmountInput("1500000")).toBe(1_500_000);
    expect(parseAmountInput(" 50.000 ")).toBe(50_000);
    expect(parseAmountInput("Rp 0")).toBe(0);
  });

  it("menolak teks kosong, desimal, dan pemisah ribuan yang salah", () => {
    expect(parseAmountInput("")).toBeNull();
    expect(parseAmountInput("Rp")).toBeNull();
    expect(parseAmountInput("1,5")).toBeNull();
    expect(parseAmountInput("1.50.000")).toBeNull();
    expect(parseAmountInput("abc")).toBeNull();
  });

  it("negatif hanya bila diizinkan", () => {
    expect(parseAmountInput("-50.000")).toBeNull();
    expect(parseAmountInput("-50.000", { allowNegative: true })).toBe(-50_000);
    expect(parseAmountInput("-", { allowNegative: true })).toBeNull();
  });
});
