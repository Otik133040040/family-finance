import { describe, expect, it } from "vitest";

import { walletSchema } from "./wallet";

describe("skema dompet", () => {
  const base = { name: " BCA ", type: "bank", openingBalance: 0 };

  it("menerima saldo awal negatif dan men-trim nama", () => {
    expect(walletSchema.parse({ ...base, openingBalance: -50_000 })).toMatchObject({ name: "BCA" });
  });

  it("menolak nama kosong, tipe asing, saldo desimal/kosong/terlalu besar", () => {
    for (const bad of [
      { name: "  " },
      { type: "kartu" },
      { openingBalance: 1.5 },
      { openingBalance: null },
      { openingBalance: 1_000_000_000_000 },
    ]) {
      expect(walletSchema.safeParse({ ...base, ...bad }).success).toBe(false);
    }
  });
});
