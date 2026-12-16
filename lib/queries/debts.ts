import "server-only";

import { connection } from "next/server";

import { debtProgress, type DebtDirection } from "@/lib/calc/debts";
import { todayWIB } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "./session";

export type DebtPayment = { id: string; amount: number; date: string; asExpense: boolean };

export type Debt = ReturnType<typeof debtProgress> & {
  id: string;
  direction: DebtDirection;
  party: string;
  principal: number;
  date: string;
  dueDate: string | null;
  note: string | null;
  payments: DebtPayment[];
};

/** Semua utang & piutang; yang jatuh temponya paling dekat dulu. */
export async function getDebts(): Promise<Debt[]> {
  await connection();
  await requireMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("debts")
    .select("*, payments:debt_payments(id, amount, paid_on, transaction_id, created_at)")
    .order("due_date", { nullsFirst: false })
    .order("created_at");
  if (error) throw new Error("Gagal memuat utang");

  const today = todayWIB();
  return data.map((d) => ({
    id: d.id,
    direction: d.direction as DebtDirection,
    party: d.party,
    principal: d.principal,
    date: d.debt_date,
    dueDate: d.due_date,
    note: d.note,
    payments: d.payments
      .sort((a, b) => b.paid_on.localeCompare(a.paid_on) || b.created_at.localeCompare(a.created_at))
      .map((p) => ({ id: p.id, amount: p.amount, date: p.paid_on, asExpense: p.transaction_id !== null })),
    ...debtProgress(d.principal, d.payments, d.due_date, today),
  }));
}
