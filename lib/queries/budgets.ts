import "server-only";

import {
  envelopes,
  parseAllocation,
  type AllocationEntry,
} from "@/lib/calc/allocation";
import { budgetRows, type BudgetCategory } from "@/lib/calc/budget";
import {
  addMonths,
  monthRange,
  monthStartDate,
  type MonthKey,
} from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { isOwner, requireMember } from "./session";

/** Pengeluaran & transfer dalam rentang waktu; bertahap karena PostgREST membatasi 1000 baris. */
async function outflowsBetween(start: Date, end: Date) {
  const supabase = await createClient();
  const size = 1000;
  const page = (from: number) =>
    supabase
      .from("transactions")
      .select(
        "type, amount, category_id, category:categories(bucket), from:wallets!transactions_wallet_id_fkey(type), to:wallets!transactions_to_wallet_id_fkey(type)",
      )
      .in("type", ["expense", "transfer"])
      .gte("occurred_at", start.toISOString())
      .lt("occurred_at", end.toISOString())
      .order("occurred_at")
      .order("id")
      .range(from, from + size - 1);

  const rows: NonNullable<Awaited<ReturnType<typeof page>>["data"]> = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from);
    if (error) throw new Error("Gagal memuat transaksi");
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

export async function getBudgetPage(month: MonthKey) {
  const session = await requireMember();
  const supabase = await createClient();
  const { start, end } = monthRange(month);

  const [categories, budgets, totals, outflows] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, icon, color, is_archived")
      .eq("kind", "expense")
      .order("sort_order")
      .order("name"),
    supabase
      .from("budgets")
      .select("category_id, month, amount")
      .in("month", [
        monthStartDate(month),
        monthStartDate(addMonths(month, -1)),
      ]),
    supabase.rpc("monthly_totals", {
      p_months: 1,
      p_end_month: monthStartDate(month),
    }),
    outflowsBetween(start, end),
  ]);
  if (categories.error || budgets.error || totals.error)
    throw new Error("Gagal memuat anggaran");

  const list: BudgetCategory[] = categories.data.map((c) => ({
    id: c.id,
    name: c.name,
    icon: c.icon,
    color: c.color,
    isArchived: c.is_archived,
  }));
  const current = new Map(
    budgets.data
      .filter((b) => b.month === monthStartDate(month))
      .map((b) => [b.category_id, b.amount]),
  );

  const spent = new Map<string, number>();
  const entries: AllocationEntry[] = [];
  for (const row of outflows) {
    if (row.type === "expense") {
      if (row.category_id)
        spent.set(
          row.category_id,
          (spent.get(row.category_id) ?? 0) + row.amount,
        );
      entries.push({
        type: "expense",
        amount: row.amount,
        bucket: row.category?.bucket ?? null,
      });
    } else if (row.from && row.to) {
      entries.push({
        type: "transfer",
        amount: row.amount,
        fromType: row.from.type,
        toType: row.to.type,
      });
    }
  }

  const income = totals.data.at(-1)?.income ?? 0;
  const allocation = parseAllocation(session.family.allocation);

  return {
    rows: budgetRows(list, current, spent),
    /** Untuk form Atur Anggaran: hanya kategori aktif. */
    editable: list
      .filter((c) => !c.isArchived)
      .map((c) => ({ ...c, amount: current.get(c.id) ?? null })),
    income,
    allocation,
    envelopes: envelopes(income, allocation, entries),
    isOwner: isOwner(session),
  };
}
