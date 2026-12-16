import "server-only";

import { connection } from "next/server";
import { cache } from "react";

import { billStatus, type BillStatus, type Recurrence } from "@/lib/calc/bills";
import { todayWIB, type DateKey } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "./session";

export type Bill = {
  id: string;
  name: string;
  icon: string;
  color: string | null;
  amount: number;
  categoryId: string | null;
  walletId: string | null;
  recurrence: Recurrence;
  nextDueDate: DateKey;
  isActive: boolean;
  status: BillStatus;
};

/** Semua tagihan keluarga, urut jatuh tempo terdekat. */
export const getBills = cache(async (): Promise<Bill[]> => {
  await connection();
  await requireMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bills")
    .select("*, category:categories(color)")
    .order("next_due_date")
    .order("name");
  if (error) throw new Error("Gagal memuat tagihan");

  const today = todayWIB();
  return data.map((b) => ({
    id: b.id,
    name: b.name,
    icon: b.icon,
    color: b.category?.color ?? null,
    amount: b.amount,
    categoryId: b.category_id,
    walletId: b.wallet_id,
    recurrence: b.recurrence as Recurrence,
    nextDueDate: b.next_due_date,
    isActive: b.is_active,
    status: billStatus(b.next_due_date, today),
  }));
});

export async function getActiveBills() {
  return (await getBills()).filter((b) => b.isActive);
}

/** Lewat jatuh tempo atau ≤ 3 hari lagi (notifikasi dalam aplikasi). */
export async function getDueBills() {
  return (await getActiveBills()).filter((b) => b.status !== "later");
}
