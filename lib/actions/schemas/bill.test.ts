import { describe, expect, it } from "vitest";

import { billSchema, payBillSchema } from "./bill";

const id = "6f1c3b52-1c1a-4f0e-9a1d-2b6a0e6c9d11";
const bill = { name: " Listrik ", categoryId: id, walletId: id, amount: 485000, recurrence: "monthly", nextDueDate: "2026-12-20" };

describe("billSchema", () => {
  it("menerima tagihan lengkap dan memangkas nama", () => {
    expect(billSchema.parse(bill).name).toBe("Listrik");
  });

  it("menolak nominal 0, tanggal ngawur, dan pengulangan lain", () => {
    expect(billSchema.safeParse({ ...bill, amount: 0 }).success).toBe(false);
    expect(billSchema.safeParse({ ...bill, nextDueDate: "2026-02-30" }).success).toBe(false);
    expect(billSchema.safeParse({ ...bill, recurrence: "weekly" }).success).toBe(false);
  });
});

describe("payBillSchema", () => {
  it("tanggal bayar tidak boleh di masa depan", () => {
    const pay = { billId: id, dueDate: "2026-12-20", amount: 1, walletId: id, categoryId: id, memberId: id };
    expect(payBillSchema.safeParse({ ...pay, date: "2020-01-01" }).success).toBe(true);
    expect(payBillSchema.safeParse({ ...pay, date: "2999-01-01" }).success).toBe(false);
  });
});
