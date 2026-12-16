import { DonutChart } from "@/components/charts/donut-chart";
import { sliceColor } from "@/components/charts/slice-color";
import { TrendChart } from "@/components/charts/trend-chart";
import { WalletStrip } from "@/components/wallets/wallet-strip";
import { currentMonthKey, type MonthKey } from "@/lib/dates";
import { formatBulanPendek, formatPercent } from "@/lib/format";
import { getActiveBills } from "@/lib/queries/bills";
import { getDashboard } from "@/lib/queries/dashboard";
import { getWallets } from "@/lib/queries/wallets";
import { cn } from "@/lib/utils";
import { card, EmptyState, InsightCard, NetWorthCard, RecentTransactions, SummaryCards, UpcomingBills, WalletList } from "./cards";

/** Satu tata letak responsif (PRD F6). Di desktop urutannya diatur dengan `lg:order-*`. */
export async function Dashboard({ month }: { month: MonthKey }) {
  const [data, wallets, bills] = await Promise.all([getDashboard(month), getWallets(), getActiveBills()]);
  const { netWorth, summary, spending, trend, recent } = data;
  const range = trend.length ? `${formatBulanPendek(trend[0].month)} – ${formatBulanPendek(month)}` : "";

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section aria-label="Ringkasan keuangan" className="grid grid-cols-3 gap-gutter-sm md:gap-gutter-md xl:grid-cols-4">
        <NetWorthCard
          value={netWorth.value}
          change={netWorth.change}
          series={netWorth.series}
          isCurrentMonth={month === currentMonthKey()}
          className="col-span-3 xl:col-span-1"
        />
        <SummaryCards {...summary} month={month} />
      </section>

      {recent.length === 0 ? (
        <>
          <WalletStrip wallets={wallets} />
          {bills.length > 0 && <UpcomingBills bills={bills} />}
          <EmptyState />
        </>
      ) : (
        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-3">
          <div className="min-w-0 lg:hidden">
            <WalletStrip wallets={wallets} />
          </div>

          <article className={cn(card, "hidden min-w-0 p-gutter-lg lg:order-1 lg:col-span-2 lg:block")}>
            <div className="mb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-title-lg text-light-on-surface">Tren Pemasukan vs Pengeluaran</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">12 bulan terakhir ({range})</p>
              </div>
              <div className="flex gap-gutter-lg font-label text-label-sm text-light-on-surface">
                <span className="inline-flex items-center gap-gutter-xs">
                  <span className="size-2.5 rounded-full bg-income" /> Pemasukan
                </span>
                <span className="inline-flex items-center gap-gutter-xs">
                  <span className="size-2.5 rounded-full bg-expense" /> Pengeluaran
                </span>
              </div>
            </div>
            <TrendChart data={trend} />
          </article>

          <article className={cn(card, "p-gutter-lg lg:order-2")}>
            <div className="mb-gutter-md flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-md text-light-on-surface">Pengeluaran Kategori</h2>
              <span className="font-label text-label-sm text-light-on-surface-variant">{formatBulanPendek(month)}</span>
            </div>
            {spending.total === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant">Belum ada pengeluaran bulan ini.</p>
            ) : (
              <div className="flex items-center gap-gutter-lg lg:flex-col lg:items-stretch">
                <div className="flex justify-center">
                  <DonutChart slices={spending.slices} total={spending.total} />
                </div>
                <ul className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                  {spending.slices.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-gutter-sm">
                      <span className="flex min-w-0 items-center gap-gutter-sm font-body text-body-sm text-light-on-surface">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: sliceColor(s.color) }} />
                        <span className="truncate">{s.name}</span>
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface tabular-nums">
                        {formatPercent(s.percent, { decimals: 0 })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>

          <div className={cn("min-w-0 flex-col gap-gutter-lg lg:order-3", data.insight || bills.length > 0 ? "flex" : "hidden lg:flex")}>
            {data.insight && <InsightCard {...data.insight} />}
            {bills.length > 0 && <UpcomingBills bills={bills} />}
            <WalletList wallets={wallets} className="hidden lg:block" />
          </div>
          <RecentTransactions items={recent} className="min-w-0 lg:order-4 lg:col-span-2" />
        </div>
      )}
    </div>
  );
}
