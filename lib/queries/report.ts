import "server-only";

import type { ReportRow } from "@/lib/calc/report";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "./session";

export type ReportTransaction = ReportRow & { note: string | null };

/** Semua transaksi dalam rentang waktu, lama → baru; dibaca bertahap (PostgREST maks 1000 baris). */
export async function transactionsBetween(start: Date, end: Date): Promise<ReportTransaction[]> {
  await requireMember();
  const supabase = await createClient();
  const rows: ReportTransaction[] = [];
  const size = 1000;

  for (let from = 0; ; from += size) {
    const { data, error } = await supabase
      .from("transactions")
      .select(
        `type, amount, occurred_at, note, wallet_id, to_wallet_id, category_id, member_id,
         wallet:wallets!transactions_wallet_id_fkey(name),
         to_wallet:wallets!transactions_to_wallet_id_fkey(name),
         category:categories(name, color),
         member:members(display_name)`,
      )
      .gte("occurred_at", start.toISOString())
      .lt("occurred_at", end.toISOString())
      .order("occurred_at")
      .order("id")
      .range(from, from + size - 1);
    if (error) throw new Error("Gagal memuat laporan");

    rows.push(
      ...data.map((t) => ({
        type: t.type,
        amount: t.amount,
        occurredAt: t.occurred_at,
        note: t.note,
        categoryId: t.category_id,
        categoryName: t.category?.name ?? null,
        categoryColor: t.category?.color ?? null,
        memberId: t.member_id,
        memberName: t.member?.display_name ?? null,
        walletId: t.wallet_id,
        walletName: t.wallet?.name ?? "—",
        toWalletId: t.to_wallet_id,
        toWalletName: t.to_wallet?.name ?? null,
      })),
    );
    if (data.length < size) return rows;
  }
}
