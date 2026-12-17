import Link from "next/link";

import { BillSummary } from "@/components/bills/bill-row";
import { Sparkline } from "@/components/charts/sparkline";
import { Money } from "@/components/money/money";
import { TransactionIcon } from "@/components/transactions/transaction-icon";
import { Icon } from "@/components/ui/icon";
import { expenseShareOfIncome } from "@/lib/calc/dashboard";
import type { MonthKey } from "@/lib/dates";
import type { Bill } from "@/lib/queries/bills";
import { formatBulan, formatJam, formatPercent, formatTanggalRelatif } from "@/lib/format";
import { subtitleOf, titleOf, type TransactionItem } from "@/lib/transactions";
import { cn } from "@/lib/utils";
import { WALLET_TYPE_META, type WalletWithBalance } from "@/lib/wallets";

export const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";

export function NetWorthCard({
  value,
  change,
  series,
  isCurrentMonth,
  className,
}: {
  value: number;
  change: { amount: number; percent: number | null };
  series: { month: MonthKey; value: number }[];
  isCurrentMonth: boolean;
  className?: string;
}) {
  const down = change.amount < 0;
  return (
    <article className={cn(card, "flex flex-col justify-between gap-gutter-sm p-gutter-lg", className)}>
      <div className="flex items-start justify-between gap-gutter-sm">
        <h2 className="font-label text-label-md text-light-on-surface-variant">Kekayaan Bersih</h2>
        {change.percent !== null && (
          <span
            className={cn(
              "inline-flex items-center gap-gutter-xs rounded-full px-gutter-sm py-0.5 font-label text-label-sm tabular-nums",
              down ? "bg-expense-container text-on-expense-container" : "bg-income-container text-on-income-container",
            )}
          >
            <Icon name={down ? "trending_down" : "trending_up"} className="text-body-sm" />
            {formatPercent(change.percent, { sign: true })}
          </span>
        )}
      </div>
      <p className="font-headline text-display-lg-mobile text-light-on-surface xl:text-headline-lg">
        <Money value={value} negativeRed />
      </p>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        {change.amount === 0 ? (
          "Belum berubah"
        ) : (
          <Money value={Math.abs(change.amount)} sign={down ? "expense" : "income"} />
        )}{" "}
        {isCurrentMonth ? "bulan ini" : "pada bulan itu"}
      </p>
      <div className="lg:hidden">
        <Sparkline data={series} />
      </div>
    </article>
  );
}

export function SummaryCards({
  income,
  expense,
  balance,
  month,
}: {
  income: number;
  expense: number;
  balance: number;
  month: MonthKey;
}) {
  const share = expenseShareOfIncome(income, expense);
  const items = [
    {
      label: "Pemasukan",
      value: income,
      dot: "bg-income",
      color: "text-income",
      icon: "arrow_downward",
      tone: "bg-income-container text-income",
      note: formatBulan(month),
    },
    {
      label: "Pengeluaran",
      value: expense,
      dot: "bg-expense",
      color: "text-expense",
      icon: "arrow_upward",
      tone: "bg-expense-container text-expense",
      note: share === null ? "— dari pemasukan" : `${formatPercent(share)} dari pemasukan`,
    },
    {
      label: "Sisa",
      value: balance,
      dot: "bg-brand-teal",
      color: balance < 0 ? "text-expense" : "text-light-primary",
      icon: "account_balance_wallet",
      tone: "bg-brand-teal-soft text-light-primary",
      note: balance < 0 ? "Pengeluaran melebihi pemasukan" : "Siap dialokasikan",
    },
  ];
  return items.map((item) => (
    <article
      key={item.label}
      className={cn(card, "flex min-w-0 flex-col justify-between gap-gutter-xs p-gutter-md md:p-gutter-lg")}
    >
      <div className="flex items-center justify-between gap-gutter-xs">
        <h2 className="flex items-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant md:text-label-md">
          <span className={cn("size-2 rounded-full md:hidden", item.dot)} />
          {item.label}
          <span className="sr-only"> bulan ini</span>
        </h2>
        <span className={cn("hidden size-8 items-center justify-center rounded-md md:flex", item.tone)}>
          <Icon name={item.icon} className="text-title-sm" />
        </span>
      </div>
      <p className={cn("font-headline text-title-sm md:text-headline-md", item.color)}>
        <span className="md:hidden">
          <Money value={item.value} compact />
        </span>
        <span className="hidden md:inline">
          <Money value={item.value} />
        </span>
      </p>
      <p className="hidden font-body text-body-sm text-light-on-surface-variant md:block">{item.note}</p>
    </article>
  ));
}

export function InsightCard({ name, percent, className }: { name: string; percent: number; className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-gutter-md rounded-lg border border-light-outline-variant bg-warning-container p-gutter-md",
        className,
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-light-surface-container-lowest text-warning">
        <Icon name="lightbulb" className="text-title-lg" />
      </span>
      <p className="font-body text-body-md text-pretty text-on-warning-container">
        Pengeluaran {name} naik {formatPercent(percent, { decimals: 0 })} dari bulan lalu
      </p>
    </div>
  );
}

/** Daftar dompet ringkas untuk desktop. */
export function WalletList({ wallets, className }: { wallets: WalletWithBalance[]; className?: string }) {
  return (
    <article className={cn(card, "p-gutter-lg", className)}>
      <div className="mb-gutter-sm flex flex-wrap items-center justify-between gap-x-gutter-sm">
        <h2 className="font-headline text-title-md text-light-on-surface">Dompet Keluarga</h2>
        <Link href="/dompet" className="inline-flex min-h-11 min-w-11 items-center justify-end font-label text-label-md text-light-primary">
          Lihat semua
        </Link>
      </div>
      <ul className="divide-y divide-light-outline-variant">
        {wallets
          .filter((w) => !w.isArchived)
          .map((w) => (
            <li key={w.id} className="flex items-center justify-between gap-gutter-md py-gutter-sm">
              <span className="flex min-w-0 items-center gap-gutter-md">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-md",
                    WALLET_TYPE_META[w.type].tone,
                  )}
                >
                  <Icon name={WALLET_TYPE_META[w.type].icon} className="text-title-sm" />
                </span>
                <span className="truncate font-headline text-title-sm text-light-on-surface">{w.name}</span>
              </span>
              <Money value={w.balance} negativeRed className="font-headline text-title-sm text-light-on-surface" />
            </li>
          ))}
      </ul>
    </article>
  );
}

export function RecentTransactions({ items, className }: { items: TransactionItem[]; className?: string }) {
  return (
    <article className={cn(card, "p-gutter-md md:p-gutter-lg", className)}>
      <div className="mb-gutter-sm flex items-center justify-between">
        <h2 className="font-headline text-title-md text-light-on-surface">Transaksi Terbaru</h2>
        <Link href="/transaksi" className="inline-flex min-h-11 min-w-11 items-center justify-end font-label text-label-md text-light-primary">
          Semua
        </Link>
      </div>
      <ul className="divide-y divide-light-outline-variant">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/transaksi/${item.id}`}
              className="flex min-h-14 items-center justify-between gap-gutter-md py-gutter-sm"
            >
              <span className="flex min-w-0 items-center gap-gutter-md">
                <TransactionIcon item={item} />
                <span className="min-w-0">
                  <span className="block truncate font-headline text-title-sm text-light-on-surface">
                    {titleOf(item)}
                  </span>
                  <span className="block truncate font-body text-body-sm text-light-on-surface-variant">
                    {formatTanggalRelatif(item.occurredAt)} · {subtitleOf(item, formatJam(item.occurredAt))}
                  </span>
                </span>
              </span>
              <Money value={item.amount} sign={item.type} className="font-headline text-title-sm" />
            </Link>
          </li>
        ))}
      </ul>
    </article>
  );
}

/** 3 tagihan aktif terdekat (F11). */
export function UpcomingBills({ bills, className }: { bills: Bill[]; className?: string }) {
  return (
    <article className={cn(card, "p-gutter-md md:p-gutter-lg", className)}>
      <div className="mb-gutter-sm flex items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-title-md text-light-on-surface">Tagihan Mendatang</h2>
        <Link href="/tagihan" className="inline-flex min-h-11 min-w-11 items-center justify-end font-label text-label-md text-light-primary">
          Semua
        </Link>
      </div>
      <ul className="divide-y divide-light-outline-variant">
        {bills.slice(0, 3).map((bill) => (
          <li key={bill.id} className="flex py-gutter-sm">
            <BillSummary bill={bill} />
          </li>
        ))}
      </ul>
    </article>
  );
}

export function EmptyState() {
  return (
    <section className={cn(card, "flex flex-col items-center gap-gutter-md px-gutter-xl py-section text-center")}>
      <span className="flex size-16 items-center justify-center rounded-full bg-brand-teal-soft text-brand-teal">
        <Icon name="receipt_long" className="text-display-lg" />
      </span>
      <h2 className="font-headline text-headline-md text-light-on-surface">Belum ada transaksi</h2>
      <p className="max-w-sm font-body text-body-md text-light-on-surface-variant">
        Catat pemasukan atau pengeluaran pertama supaya ringkasan keuangan keluarga muncul di sini.
      </p>
      <Link
        href="/transaksi/baru"
        className="inline-flex h-11 items-center gap-gutter-xs rounded-md bg-light-primary px-gutter-xl font-label text-label-lg text-light-on-primary"
      >
        <Icon name="add" className="text-title-md" /> Catat transaksi pertama
      </Link>
    </section>
  );
}
