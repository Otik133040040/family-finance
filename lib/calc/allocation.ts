/** Amplop alokasi gaji (PRD §7). */
export const BUCKETS = [
  "kebutuhan",
  "tabungan",
  "investasi",
  "keinginan",
] as const;
export type Bucket = (typeof BUCKETS)[number];
export type Allocation = Record<Bucket, number>;

export const DEFAULT_ALLOCATION: Allocation = {
  kebutuhan: 50,
  tabungan: 20,
  investasi: 20,
  keinginan: 10,
};

export type AllocationEntry =
  | { type: "expense"; amount: number; bucket: string | null }
  | { type: "transfer"; amount: number; fromType: string; toType: string };

export type Envelope = {
  bucket: Bucket;
  percent: number;
  allocated: number;
  used: number;
  /** Boleh negatif. */
  remaining: number;
};

/** Isi kolom jsonb `families.allocation`; bentuk tak dikenal → aturan 50/20/20/10. */
export function parseAllocation(value: unknown): Allocation {
  const record = value as Partial<Record<Bucket, unknown>> | null;
  if (!record || !BUCKETS.every((b) => Number.isInteger(record[b])))
    return DEFAULT_ALLOCATION;
  return Object.fromEntries(BUCKETS.map((b) => [b, record[b]])) as Allocation;
}

const isStash = (walletType: string) =>
  walletType === "savings" || walletType === "investment";

/** Amplop yang terpakai oleh satu transaksi; null = tidak masuk amplop mana pun. */
function bucketOf(entry: AllocationEntry): Bucket | null {
  if (entry.type === "expense")
    return BUCKETS.find((b) => b === entry.bucket) ?? null;
  // Pindah antar dompet tabungan/investasi tidak dihitung, supaya tidak dobel.
  if (isStash(entry.fromType) || !isStash(entry.toType)) return null;
  return entry.toType === "savings" ? "tabungan" : "investasi";
}

export function envelopes(
  income: number,
  allocation: Allocation,
  entries: AllocationEntry[],
): Envelope[] {
  const used: Allocation = {
    kebutuhan: 0,
    tabungan: 0,
    investasi: 0,
    keinginan: 0,
  };
  for (const entry of entries) {
    const bucket = bucketOf(entry);
    if (bucket) used[bucket] += entry.amount;
  }
  return BUCKETS.map((bucket) => {
    const percent = allocation[bucket];
    const allocated = Math.round((income * percent) / 100);
    return {
      bucket,
      percent,
      allocated,
      used: used[bucket],
      remaining: allocated - used[bucket],
    };
  });
}
