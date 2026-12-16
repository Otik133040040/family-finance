import { describe, expect, it } from "vitest";

import { addMonths, currentMonthKey, todayWIB } from "@/lib/dates";
import { isOwnReceiptPath, transactionSchema } from "./transaction";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const base = { amount: 50_000, walletId: A, memberId: A, date: todayWIB(), note: "", receiptPath: null };

describe("skema transaksi", () => {
  it("menerima pengeluaran, pemasukan, dan transfer", () => {
    expect(transactionSchema.safeParse({ ...base, type: "expense", categoryId: B }).success).toBe(true);
    expect(transactionSchema.safeParse({ ...base, type: "income", categoryId: B }).success).toBe(true);
    expect(transactionSchema.safeParse({ ...base, type: "transfer", toWalletId: B }).success).toBe(true);
  });

  it("menolak nominal 0 atau terlalu besar, tanpa kategori, dan dompet transfer sama", () => {
    for (const bad of [
      { type: "expense", categoryId: B, amount: 0 },
      { type: "expense", categoryId: B, amount: 1_000_000_000_000 },
      { type: "expense" },
      { type: "transfer", toWalletId: A },
      { type: "expense", categoryId: B, note: "x".repeat(201) },
    ]) {
      expect(transactionSchema.safeParse({ ...base, ...bad }).success).toBe(false);
    }
  });

  it("menolak tanggal masa depan", () => {
    const date = `${addMonths(currentMonthKey(), 1)}-01`;
    expect(transactionSchema.safeParse({ ...base, type: "expense", categoryId: B, date }).success).toBe(false);
  });

  it("struk hanya boleh di folder keluarga sendiri", () => {
    expect(isOwnReceiptPath(`${A}/abc-1.webp`, A)).toBe(true);
    expect(isOwnReceiptPath(`${B}/abc.webp`, A)).toBe(false);
    expect(isOwnReceiptPath(`${A}/../${B}/abc.webp`, A)).toBe(false);
    expect(isOwnReceiptPath(`${A}/abc.pdf`, A)).toBe(false);
  });
});
