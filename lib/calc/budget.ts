/** Pemakaian anggaran per kategori (PRD §7, §7.1). */
export type BudgetLevel = "normal" | "near" | "over";

export type BudgetStatus = {
  /** Dibulatkan ke bawah, supaya 99,6% tidak tampil sebagai 100%. */
  percent: number;
  level: BudgetLevel;
  /** Negatif = melebihi batas. */
  remaining: number;
};

export function budgetStatus(spent: number, amount: number): BudgetStatus {
  const percent = Math.floor((spent * 100) / amount);
  const level = percent >= 100 ? "over" : percent >= 80 ? "near" : "normal";
  return { percent, level, remaining: amount - spent };
}

export type BudgetCategory = {
  id: string;
  name: string;
  icon: string;
  color: string | null;
  isArchived: boolean;
};

export type BudgetRow = BudgetCategory & {
  spent: number;
  /** null = belum ada anggaran (termasuk anggaran Rp0): tidak dihitung persen. */
  amount: number | null;
  status: BudgetStatus | null;
};

/**
 * Kategori beranggaran diurutkan dari persen pemakaian tertinggi, disusul kategori tanpa anggaran
 * yang sudah ada pengeluarannya. Kategori tanpa anggaran dan tanpa pengeluaran tidak ditampilkan.
 */
export function budgetRows(
  categories: BudgetCategory[],
  budgets: ReadonlyMap<string, number>,
  spent: ReadonlyMap<string, number>,
): BudgetRow[] {
  return categories
    .map((category) => {
      const used = spent.get(category.id) ?? 0;
      const amount = budgets.get(category.id) || null;
      return {
        ...category,
        spent: used,
        amount,
        status: amount ? budgetStatus(used, amount) : null,
      };
    })
    .filter((row) => row.amount !== null || row.spent > 0)
    .sort((a, b) => {
      if (a.amount !== null && b.amount !== null) {
        return b.spent / b.amount - a.spent / a.amount || b.amount - a.amount;
      }
      if (a.amount !== null) return -1;
      if (b.amount !== null) return 1;
      return b.spent - a.spent;
    });
}
