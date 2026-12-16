import { describe, expect, it } from "vitest";

import { debtProgress } from "./debts";

describe("debtProgress", () => {
  const today = "2026-12-16";

  it("sisa dan persen dari pembayaran", () => {
    expect(debtProgress(3000, [{ amount: 1000 }, { amount: 1000 }], null, today)).toEqual({
      paid: 2000,
      remaining: 1000,
      percent: 66,
      status: "open",
    });
  });

  it("terlambat hanya bila lewat jatuh tempo dan belum lunas", () => {
    expect(debtProgress(100, [], "2026-12-15", today).status).toBe("overdue");
    expect(debtProgress(100, [], "2026-12-16", today).status).toBe("open");
    expect(debtProgress(100, [{ amount: 100 }], "2026-01-01", today)).toMatchObject({ remaining: 0, status: "paid" });
    expect(debtProgress(100, [{ amount: 150 }], null, today)).toMatchObject({ remaining: 0, percent: 100 });
  });
});
