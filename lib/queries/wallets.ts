import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { WalletWithBalance } from "@/lib/wallets";

/** Semua dompet keluarga (termasuk terarsip) beserta saldo dari view wallet_balances. */
export const getWallets = cache(async (): Promise<WalletWithBalance[]> => {
  const supabase = await createClient();
  const [wallets, balances] = await Promise.all([
    supabase
      .from("wallets")
      .select("id, name, type, opening_balance, is_archived")
      .order("sort_order")
      .order("created_at"),
    supabase.from("wallet_balances").select("wallet_id, balance"),
  ]);
  if (wallets.error || balances.error) throw new Error("Gagal memuat dompet");

  const byId = new Map(balances.data.map((b) => [b.wallet_id, b.balance ?? 0]));
  return wallets.data.map((w) => ({
    id: w.id,
    name: w.name,
    type: w.type,
    openingBalance: w.opening_balance,
    balance: byId.get(w.id) ?? w.opening_balance,
    isArchived: w.is_archived,
  }));
});
