/** Laporan bulanan/tahunan (PRD F12). Semua fungsi murni. */
import {
  addMonths,
  currentMonthKey,
  dateKeyOf,
  isValidMonthKey,
  monthDiff,
  monthRange,
  type MonthKey,
} from "@/lib/dates";
import { formatBulan } from "@/lib/format";

export type Period = {
  kind: "month" | "year";
  /** "2026-12" atau "2026". */
  key: string;
  label: string;
  previousLabel: string;
  start: Date;
  end: Date;
  previousStart: Date;
  /** Query string periode sebelum/sesudah; `next` null = sudah periode berjalan. */
  previous: string;
  next: string | null;
};

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** ?periode=tahun&tahun=2026 atau ?bulan=2026-12. Tidak bisa melewati periode berjalan. */
export function parsePeriod(params: Params, now: Date = new Date()): Period {
  const current = currentMonthKey(now);

  if (first(params.periode) === "tahun") {
    const thisYear = Number(current.slice(0, 4));
    const raw = first(params.tahun) ?? "";
    const year = /^\d{4}$/.test(raw) ? Math.min(Math.max(Number(raw), 2000), thisYear) : thisYear;
    const query = (y: number) => `periode=tahun&tahun=${y}`;
    return {
      kind: "year",
      key: String(year),
      label: `Tahun ${year}`,
      previousLabel: `tahun ${year - 1}`,
      start: monthRange(`${year}-01`).start,
      end: monthRange(`${year}-12`).end,
      previousStart: monthRange(`${year - 1}-01`).start,
      previous: query(year - 1),
      next: year < thisYear ? query(year + 1) : null,
    };
  }

  const raw = first(params.bulan);
  const month: MonthKey = isValidMonthKey(raw) && monthDiff(raw, current) >= 0 ? raw : current;
  const previous = addMonths(month, -1);
  return {
    kind: "month",
    key: month,
    label: formatBulan(month),
    previousLabel: formatBulan(previous),
    ...monthRange(month),
    previousStart: monthRange(previous).start,
    previous: `bulan=${previous}`,
    next: month < current ? `bulan=${addMonths(month, 1)}` : null,
  };
}

export type ReportRow = {
  type: "income" | "expense" | "transfer";
  amount: number;
  occurredAt: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  memberId: string | null;
  memberName: string | null;
  walletId: string;
  walletName: string;
  toWalletId: string | null;
  toWalletName: string | null;
};

export type Change = { amount: number; percent: number | null };

/** Selisih terhadap periode sebelumnya; persen null bila sebelumnya 0. */
export function change(current: number, previous: number): Change {
  return { amount: current - previous, percent: previous ? ((current - previous) / Math.abs(previous)) * 100 : null };
}

export function totalsOf(rows: ReportRow[]) {
  let income = 0;
  let expense = 0;
  for (const r of rows) {
    if (r.type === "income") income += r.amount;
    else if (r.type === "expense") expense += r.amount;
  }
  return { income, expense, balance: income - expense };
}

export type CategoryLine = { id: string; name: string; color: string | null; amount: number; previous: number };

/** Per kategori, terbesar dulu; kategori yang hanya ada di periode lalu ikut (Rp0). */
export function byCategory(rows: ReportRow[], previousRows: ReportRow[], type: "income" | "expense") {
  const lines = new Map<string, CategoryLine>();
  const add = (list: ReportRow[], field: "amount" | "previous") => {
    for (const r of list) {
      if (r.type !== type) continue;
      const id = r.categoryId ?? "-";
      const line = lines.get(id) ?? {
        id,
        name: r.categoryName ?? "Tanpa kategori",
        color: r.categoryColor,
        amount: 0,
        previous: 0,
      };
      line[field] += r.amount;
      lines.set(id, line);
    }
  };
  add(rows, "amount");
  add(previousRows, "previous");
  return [...lines.values()].sort((a, b) => b.amount - a.amount || b.previous - a.previous);
}

export type MemberLine = { id: string; name: string; income: number; expense: number };

export function byMember(rows: ReportRow[]) {
  const lines = new Map<string, MemberLine>();
  for (const r of rows) {
    if (r.type === "transfer") continue;
    const id = r.memberId ?? "-";
    const line = lines.get(id) ?? { id, name: r.memberName ?? "—", income: 0, expense: 0 };
    line[r.type] += r.amount;
    lines.set(id, line);
  }
  return [...lines.values()].sort((a, b) => b.expense - a.expense || b.income - a.income);
}

export type WalletLine = {
  id: string;
  name: string;
  income: number;
  expense: number;
  transferIn: number;
  transferOut: number;
};

export function byWallet(rows: ReportRow[]) {
  const lines = new Map<string, WalletLine>();
  const line = (id: string, name: string) => {
    let found = lines.get(id);
    if (!found) lines.set(id, (found = { id, name, income: 0, expense: 0, transferIn: 0, transferOut: 0 }));
    return found;
  };
  for (const r of rows) {
    const from = line(r.walletId, r.walletName);
    if (r.type === "transfer") {
      from.transferOut += r.amount;
      if (r.toWalletId) line(r.toWalletId, r.toWalletName ?? "—").transferIn += r.amount;
    } else from[r.type] += r.amount;
  }
  return [...lines.values()].sort((a, b) => b.expense - a.expense || a.name.localeCompare(b.name));
}

/** Ringkasan 12 bulan untuk laporan tahunan. */
export function byMonth(rows: ReportRow[], year: string) {
  return Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, "0")}`;
    return { month, ...totalsOf(rows.filter((r) => dateKeyOf(r.occurredAt).startsWith(month))) };
  });
}
