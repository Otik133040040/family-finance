import { describe, expect, it } from "vitest";

import { totalActiveBalance, WALLET_TYPE_META, WALLET_TYPES } from "./wallets";

describe("dompet", () => {
  it("total hanya dompet aktif, termasuk saldo minus", () => {
    expect(
      totalActiveBalance([
        { balance: 1_000_000, isArchived: false },
        { balance: -250_000, isArchived: false },
        { balance: 500_000, isArchived: true },
      ]),
    ).toBe(750_000);
    expect(totalActiveBalance([])).toBe(0);
  });

  it("setiap tipe punya label dan ikon", () => {
    for (const type of WALLET_TYPES) {
      expect(WALLET_TYPE_META[type].label).toBeTruthy();
      expect(WALLET_TYPE_META[type].icon).toBeTruthy();
    }
  });
});
