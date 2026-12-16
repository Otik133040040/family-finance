import { describe, expect, it } from "vitest";

import { billStatus, daysUntil, nextDueDate } from "./bills";

describe("nextDueDate", () => {
  it("memajukan satu bulan, melewati pergantian tahun", () => {
    expect(nextDueDate("2026-12-20", 20, "monthly")).toBe("2027-01-20");
  });

  it("membatasi ke akhir bulan lalu kembali ke tanggal semula", () => {
    expect(nextDueDate("2027-01-31", 31, "monthly")).toBe("2027-02-28");
    expect(nextDueDate("2027-02-28", 31, "monthly")).toBe("2027-03-31");
    expect(nextDueDate("2028-01-30", 30, "monthly")).toBe("2028-02-29");
  });

  it("tahunan, termasuk 29 Februari", () => {
    expect(nextDueDate("2028-02-29", 29, "yearly")).toBe("2029-02-28");
    expect(nextDueDate("2031-02-28", 29, "yearly")).toBe("2032-02-29");
  });

  it("sekali bayar tidak punya jatuh tempo berikutnya", () => {
    expect(nextDueDate("2026-12-20", 20, "once")).toBeNull();
  });
});

describe("billStatus", () => {
  it("lewat, ≤ 3 hari lagi, dan masih lama", () => {
    const today = "2026-12-30";
    expect(daysUntil("2027-01-02", today)).toBe(3);
    expect(billStatus("2026-12-29", today)).toBe("overdue");
    expect(billStatus("2026-12-30", today)).toBe("soon");
    expect(billStatus("2027-01-02", today)).toBe("soon");
    expect(billStatus("2027-01-03", today)).toBe("later");
  });
});
