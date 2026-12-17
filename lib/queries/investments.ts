import "server-only";

import { connection } from "next/server";

import type { AssetType } from "@/lib/calc/investments";
import { monthKeyOf } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "./session";

export type Holding = {
  id: string;
  walletId: string;
  name: string;
  assetType: AssetType;
  quantity: number;
  unitLabel: string;
  costBasis: number;
  currentValue: number;
  /** Dasar nilai bila disinkronkan (mis. "Harga beli kembali Antam…"); null = diisi manual. */
  valueSource: string | null;
  valueUpdatedAt: string;
};

export async function getPortfolio() {
  await connection();
  await requireMember();
  const supabase = await createClient();
  const [holdings, series] = await Promise.all([
    supabase.from("investment_holdings").select("*").order("current_value", { ascending: false }).order("name"),
    supabase.rpc("portfolio_series", { p_months: 6 }),
  ]);
  if (holdings.error || series.error) throw new Error("Gagal memuat investasi");

  return {
    holdings: holdings.data.map(
      (h): Holding => ({
        id: h.id,
        walletId: h.wallet_id,
        name: h.name,
        assetType: h.asset_type as AssetType,
        quantity: h.quantity,
        unitLabel: h.unit_label,
        costBasis: h.cost_basis,
        currentValue: h.current_value,
        valueSource: h.value_source,
        valueUpdatedAt: h.value_updated_at,
      }),
    ),
    series: series.data.map((r) => ({ month: monthKeyOf(`${r.month}T12:00:00+07:00`), value: r.value })),
  };
}
