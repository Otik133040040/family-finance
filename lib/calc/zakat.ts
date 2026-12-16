/** Kalkulator zakat (PRD F14). Alat bantu hitung; haul (kepemilikan 1 tahun) tidak diperiksa. */
export const NISAB_GOLD_GRAMS = 85;
export const MAAL_RATE = 0.025;

export function zakatMaal(assets: number, dueDebts: number, goldPrice: number) {
  const nisab = goldPrice * NISAB_GOLD_GRAMS;
  const base = Math.max(assets - dueDebts, 0);
  const obliged = goldPrice > 0 && base >= nisab;
  return { nisab, base, obliged, zakat: obliged ? Math.ceil(base * MAAL_RATE) : 0 };
}

export function zakatFitrah(people: number, perPerson: number) {
  return Math.max(Math.trunc(people), 0) * Math.max(perPerson, 0);
}

export const ZAKAT_KINDS = ["maal", "fitrah", "sedekah", "infak"] as const;
export type ZakatKind = (typeof ZAKAT_KINDS)[number];
export const ZAKAT_LABELS: Record<ZakatKind, string> = {
  maal: "Zakat maal",
  fitrah: "Zakat fitrah",
  sedekah: "Sedekah",
  infak: "Infak",
};

export function totalsByKind(records: { kind: ZakatKind; amount: number; date: string }[], year: string) {
  const totals: Record<ZakatKind, number> = { maal: 0, fitrah: 0, sedekah: 0, infak: 0 };
  for (const r of records) if (r.date.startsWith(year)) totals[r.kind] += r.amount;
  return { totals, total: ZAKAT_KINDS.reduce((sum, k) => sum + totals[k], 0) };
}
