/** Ringkasan portofolio (PRD F9). */
export const ASSET_TYPES = ["reksa_dana", "saham", "emas", "deposito", "obligasi", "kripto", "lainnya"] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

export const ASSET_TYPE_META: Record<AssetType, { label: string; icon: string; color: string | null; unit: string }> = {
  reksa_dana: { label: "Reksa Dana", icon: "pie_chart", color: "health", unit: "Unit" },
  saham: { label: "Saham", icon: "bar_chart", color: "transport", unit: "Lot" },
  emas: { label: "Emas", icon: "diamond", color: "food", unit: "gram" },
  deposito: { label: "Deposito", icon: "account_balance", color: "edu", unit: "Bulan" },
  obligasi: { label: "Obligasi", icon: "receipt_long", color: "shopping", unit: "Unit" },
  kripto: { label: "Kripto", icon: "bolt", color: "bills", unit: "Unit" },
  lainnya: { label: "Lainnya", icon: "category", color: null, unit: "Unit" },
};

export const UNIT_LABELS = ["Unit", "Lot", "gram", "Bulan"] as const;

export type PortfolioItem = { assetType: AssetType; costBasis: number; currentValue: number };

/** Persen keuntungan terhadap modal; null bila modal 0. */
export function returnPercent(value: number, cost: number): number | null {
  return cost > 0 ? ((value - cost) / cost) * 100 : null;
}

export function summarizePortfolio(items: PortfolioItem[]) {
  const value = items.reduce((sum, i) => sum + i.currentValue, 0);
  const cost = items.reduce((sum, i) => sum + i.costBasis, 0);

  const byType = new Map<AssetType, number>();
  for (const i of items) byType.set(i.assetType, (byType.get(i.assetType) ?? 0) + i.currentValue);
  const allocation = [...byType]
    .filter(([, amount]) => amount > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([type, amount]) => ({
      id: type,
      name: ASSET_TYPE_META[type].label,
      color: ASSET_TYPE_META[type].color,
      amount,
      percent: (amount / value) * 100,
    }));

  return { value, cost, gain: value - cost, gainPercent: returnPercent(value, cost), allocation };
}

/** "7,2" → 7.2; "11.420" → 11420. null bila tidak valid. Kosong = 0. */
export function parseQuantity(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,4})?$/.test(trimmed)) return null;
  return Number(trimmed.replace(/\./g, "").replace(",", "."));
}

/** 11420 → "11.420"; 7.2 → "7,2". */
export function formatQuantity(value: number): string {
  const [int, frac] = value.toFixed(4).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const decimals = frac.replace(/0+$/, "");
  return decimals ? `${grouped},${decimals}` : grouped;
}
