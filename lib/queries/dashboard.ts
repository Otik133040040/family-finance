import "server-only";

import { insight, monthSummary, netWorthChange, sumByCategory, topCategories } from "@/lib/calc/dashboard";
import { addMonths, monthKeyOf, monthRange, monthStartDate, type MonthKey } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "./session";
import { recentTransactions } from "./transactions";

/** Pengeluaran dalam rentang waktu; dibaca bertahap karena PostgREST membatasi 1000 baris. */
async function expensesBetween(start: Date, end: Date) {
  const supabase = await createClient();
  const rows: { amount: number; category: { id: string; name: string; color: string | null } | null }[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase
      .from("transactions")
      .select("amount, category:categories(id, name, color)")
      .eq("type", "expense")
      .gte("occurred_at", start.toISOString())
      .lt("occurred_at", end.toISOString())
      .order("occurred_at")
      .order("id")
      .range(from, from + size - 1);
    if (error) throw new Error("Gagal memuat pengeluaran");
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

const monthOfDate = (date: string) => monthKeyOf(`${date}T12:00:00+07:00`);

export async function getDashboard(month: MonthKey) {
  await requireMember();
  const supabase = await createClient();
  const current = monthRange(month);
  const previous = monthRange(addMonths(month, -1));
  const endMonth = monthStartDate(month);

  const [netWorth, totals, currentExpenses, previousExpenses, recent] = await Promise.all([
    supabase.rpc("net_worth_series", { p_months: 6, p_end_month: endMonth }),
    supabase.rpc("monthly_totals", { p_months: 12, p_end_month: endMonth }),
    expensesBetween(current.start, current.end),
    expensesBetween(previous.start, previous.end),
    recentTransactions(current.end),
  ]);
  if (netWorth.error || totals.error) throw new Error("Gagal memuat ringkasan");

  const series = netWorth.data.map((r) => ({ month: monthOfDate(r.month), value: r.net_worth }));
  const trend = totals.data.map((r) => ({ month: monthOfDate(r.month), income: r.income, expense: r.expense }));
  const byCategory = sumByCategory(currentExpenses);
  const value = series.at(-1)?.value ?? 0;

  return {
    netWorth: { value, change: netWorthChange(value, series.at(-2)?.value ?? 0), series },
    summary: monthSummary(trend.at(-1)),
    trend,
    spending: topCategories(byCategory),
    insight: insight(byCategory, sumByCategory(previousExpenses)),
    recent,
  };
}
