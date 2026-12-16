import "server-only";

import { connection } from "next/server";

import type { ZakatKind } from "@/lib/calc/zakat";
import { currentMonthKey, dateKeyOf, monthStartDate, todayWIB } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { getDebts } from "./debts";
import { requireMember } from "./session";

export type ZakatRecord = {
  id: string;
  kind: ZakatKind;
  amount: number;
  date: string;
  recipient: string | null;
  hasTransaction: boolean;
};

/** Catatan, pengaturan, dan nilai awal kalkulator dari data aplikasi. */
export async function getZakatPage() {
  await connection();
  await requireMember();
  const supabase = await createClient();
  const [records, settings, netWorth, debts] = await Promise.all([
    supabase.from("zakat_records").select("*").order("paid_on", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("zakat_settings").select("gold_price, fitrah_per_person").maybeSingle(),
    supabase.rpc("net_worth_series", { p_months: 1, p_end_month: monthStartDate(currentMonthKey()) }),
    getDebts(),
  ]);
  if (records.error || settings.error || netWorth.error) throw new Error("Gagal memuat zakat");

  const soon = dateKeyOf(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const owed = debts.filter((d) => d.direction === "utang");
  const remaining = owed.reduce((sum, d) => sum + d.remaining, 0);

  return {
    records: records.data.map(
      (r): ZakatRecord => ({
        id: r.id,
        kind: r.kind as ZakatKind,
        amount: r.amount,
        date: r.paid_on,
        recipient: r.recipient,
        hasTransaction: r.transaction_id !== null,
      }),
    ),
    goldPrice: settings.data?.gold_price ?? null,
    fitrahPerPerson: settings.data?.fitrah_per_person ?? null,
    // Harta = kekayaan bersih sebelum dikurangi utang.
    assets: Math.max((netWorth.data[0]?.net_worth ?? 0) + remaining, 0),
    dueDebts: owed.filter((d) => d.dueDate && d.dueDate <= soon).reduce((sum, d) => sum + d.remaining, 0),
    year: todayWIB().slice(0, 4),
  };
}
