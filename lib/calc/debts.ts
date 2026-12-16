/** Utang & piutang (PRD F13). */
export type DebtDirection = "utang" | "piutang";

export type DebtStatus = "paid" | "overdue" | "open";

/** Sisa, persen terbayar, dan status (lunas otomatis). Tanggal berupa "YYYY-MM-DD". */
export function debtProgress(principal: number, payments: { amount: number }[], dueDate: string | null, today: string) {
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  const remaining = Math.max(principal - paid, 0);
  const status: DebtStatus = remaining === 0 ? "paid" : dueDate && dueDate < today ? "overdue" : "open";
  return { paid, remaining, percent: Math.min(Math.floor((paid / principal) * 100), 100), status };
}
