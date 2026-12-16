import { describe, expect, it } from "vitest";

import { tradeSchema } from "./investment";

const id = "6f1c3b52-1c1a-4f0e-9a1d-2b6a0e6c9d11";
const trade = { holdingId: id, product: null, kind: "buy", amount: 1000, quantity: 0, date: "2026-01-02", otherWalletId: null };

describe("tradeSchema", () => {
  it("menjual atau membeli tanpa produk harus memilih aset", () => {
    expect(tradeSchema.safeParse(trade).success).toBe(true);
    expect(tradeSchema.safeParse({ ...trade, holdingId: null }).success).toBe(false);
    const product = { name: "Emas", assetType: "emas", unitLabel: "gram", walletId: id };
    expect(tradeSchema.safeParse({ ...trade, holdingId: null, product }).success).toBe(true);
    expect(tradeSchema.safeParse({ ...trade, holdingId: null, product, kind: "sell" }).success).toBe(false);
  });

  it("menolak jumlah tidak valid dan tanggal masa depan", () => {
    expect(tradeSchema.safeParse({ ...trade, quantity: Number.NaN }).success).toBe(false);
    expect(tradeSchema.safeParse({ ...trade, date: "2999-01-01" }).success).toBe(false);
  });
});
