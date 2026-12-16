/** Perhitungan Beranda (PRD §7 & §7.1). Semua fungsi murni. */

export const MIN_INSIGHT_DIFF = 100_000;
export const TOP_CATEGORIES = 5;

export function monthSummary(totals: { income: number; expense: number } | undefined) {
  const income = totals?.income ?? 0;
  const expense = totals?.expense ?? 0;
  return { income, expense, balance: income - expense };
}

/** Perubahan kekayaan dibanding akhir bulan lalu; tanpa persen bila akhir bulan lalu ≤ 0. */
export function netWorthChange(current: number, previous: number) {
  const amount = current - previous;
  return { amount, percent: previous > 0 ? (amount / previous) * 100 : null };
}

/** Pengeluaran sebagai % pemasukan; null bila pemasukan 0 (ditampilkan "—"). */
export function expenseShareOfIncome(income: number, expense: number) {
  return income > 0 ? (expense / income) * 100 : null;
}

export type CategoryAmount = { id: string; name: string; color: string | null; amount: number };
export type CategorySlice = CategoryAmount & { percent: number };

/** Jumlahkan pengeluaran per kategori, terbesar dulu. */
export function sumByCategory(
  rows: { category: { id: string; name: string; color: string | null } | null; amount: number }[],
): CategoryAmount[] {
  const byId = new Map<string, CategoryAmount>();
  for (const { category, amount } of rows) {
    if (!category) continue;
    const item = byId.get(category.id) ?? { ...category, amount: 0 };
    item.amount += amount;
    byId.set(category.id, item);
  }
  return [...byId.values()].sort((a, b) => b.amount - a.amount);
}

/** 5 kategori teratas + sisanya digabung. */
export function topCategories(sorted: CategoryAmount[], limit = TOP_CATEGORIES) {
  const total = sorted.reduce((sum, c) => sum + c.amount, 0);
  const shown = sorted.slice(0, limit);
  const rest = sorted.slice(limit).reduce((sum, c) => sum + c.amount, 0);
  if (rest > 0) shown.push({ id: "other", name: "Kategori lain", color: null, amount: rest });
  const slices: CategorySlice[] = shown.map((c) => ({ ...c, percent: total ? (c.amount / total) * 100 : 0 }));
  return { total, slices };
}

/**
 * Kategori dengan kenaikan persen terbesar vs bulan lalu (selisih ≥ Rp100.000).
 * Kategori yang bulan lalu Rp0 diabaikan; hanya kenaikan.
 */
export function insight(current: CategoryAmount[], previous: CategoryAmount[]) {
  const before = new Map(previous.map((c) => [c.id, c.amount]));
  let best: { name: string; percent: number } | null = null;
  for (const c of current) {
    const prev = before.get(c.id) ?? 0;
    if (prev <= 0 || c.amount - prev < MIN_INSIGHT_DIFF) continue;
    const percent = ((c.amount - prev) / prev) * 100;
    if (!best || percent > best.percent) best = { name: c.name, percent };
  }
  return best;
}
