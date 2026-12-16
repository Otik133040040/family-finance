import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { WalletWithBalance } from "@/lib/wallets";

/**
 * Semua dompet keluarga (termasuk terarsip) beserta saldo dari view wallet_balances.
 * Dompet investasi: saldo = kas belum diinvestasikan + nilai aset (view investment_wallets).
 */
export const getWallets = cache(async (): Promise<WalletWithBalance[]> => {
  const supabase = await createClient();
  const [wallets, balances, investments] = await Promise.all([
    supabase
      .from("wallets")
      .select("id, name, type, opening_balance, is_archived")
      .order("sort_order")
      .order("created_at"),
    supabase.from("wallet_balances").select("wallet_id, balance"),
    supabase.from("investment_wallets").select("wallet_id, cash_change, value"),
  ]);
  if (wallets.error || balances.error || investments.error) throw new Error("Gagal memuat dompet");

  const byId = new Map(balances.data.map((b) => [b.wallet_id, b.balance ?? 0]));
  const invested = new Map(investments.data.map((i) => [i.wallet_id, i]));
  return wallets.data.map((w) => {
    const recorded = byId.get(w.id) ?? w.opening_balance;
    const trades = invested.get(w.id);
    const investment =
      w.type === "investment"
        ? { cash: recorded + (trades?.cash_change ?? 0), value: trades?.value ?? 0 }
        : undefined;
    return {
      id: w.id,
      name: w.name,
      type: w.type,
      openingBalance: w.opening_balance,
      balance: investment ? investment.cash + investment.value : recorded,
      isArchived: w.is_archived,
      investment,
    };
  });
});
