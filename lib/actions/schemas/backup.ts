import { z } from "zod";

export const BACKUP_TABLES = [
  "members",
  "wallets",
  "categories",
  "transactions",
  "budgets",
  "bills",
  "investment_holdings",
  "investment_valuations",
  "investment_trades",
  "savings_goals",
  "goal_contributions",
  "debts",
  "debt_payments",
  "zakat_settings",
  "zakat_records",
] as const;

type TableName = (typeof BACKUP_TABLES)[number];
const rows = z.array(z.record(z.string(), z.unknown()));

/** Bentuk file backup. Isi tiap baris diperiksa oleh constraint database saat dipulihkan. */
export const backupSchema = z.object({
  app: z.literal("dompet-keluarga"),
  version: z.literal(1),
  exportedAt: z.string(),
  family: z.object({ name: z.string(), allocation: z.record(z.string(), z.number()) }),
  tables: z.object(Object.fromEntries(BACKUP_TABLES.map((t) => [t, rows])) as Record<TableName, typeof rows>),
});

export type Backup = z.infer<typeof backupSchema>;
