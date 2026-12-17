import { DonutChart } from "@/components/charts/donut-chart";
import { PortfolioChart } from "@/components/charts/portfolio-chart";
import { sliceColor } from "@/components/charts/slice-color";
import { Money } from "@/components/money/money";
import { summarizePortfolio } from "@/lib/calc/investments";
import type { MonthKey } from "@/lib/dates";
import { formatPercent } from "@/lib/format";
import type { Holding } from "@/lib/queries/investments";
import { cn } from "@/lib/utils";
import type { WalletWithBalance } from "@/lib/wallets";

const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";
const label = "font-label text-label-md text-light-on-surface-variant";
const line = "flex flex-wrap justify-between gap-x-gutter-sm font-body text-body-sm text-light-on-surface-variant";

export function PortfolioSummary({
  holdings,
  series,
  wallets,
}: {
  holdings: Holding[];
  series: { month: MonthKey; value: number }[];
  wallets: WalletWithBalance[];
}) {
  const { value, cost, gain, gainPercent, allocation } = summarizePortfolio(holdings);

  return (
    <>
      <section aria-label="Ringkasan portofolio" className="grid grid-cols-2 gap-gutter-md lg:grid-cols-3">
        <article className={cn(card, "col-span-2 p-gutter-lg lg:col-span-1")}>
          <p className={label}>Total Nilai Portofolio</p>
          <Money value={value} className="font-headline text-headline-lg text-light-on-surface" />
        </article>
        <article className={cn(card, "min-w-0 p-gutter-md lg:p-gutter-lg")}>
          <p className={label}>Total Keuntungan</p>
          <Money value={Math.abs(gain)} sign={gain < 0 ? "expense" : "income"} className="font-headline text-title-lg" />
          <p className={cn("font-label text-label-md tabular-nums", gain < 0 ? "text-expense" : "text-income")}>
            {formatPercent(gainPercent, { sign: true })}
          </p>
        </article>
        <article className={cn(card, "min-w-0 p-gutter-md lg:p-gutter-lg")}>
          <p className={label}>Modal Pokok</p>
          <Money value={cost} className="font-headline text-title-lg text-light-on-surface" />
        </article>
      </section>

      {holdings.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-3">
          <article className={cn(card, "min-w-0 p-gutter-lg lg:col-span-2")}>
            <h2 className="mb-gutter-md font-headline text-title-md text-light-on-surface">Riwayat Nilai Portofolio</h2>
            <PortfolioChart data={series} />
          </article>
          <article className={cn(card, "p-gutter-lg")}>
            <h2 className="mb-gutter-md font-headline text-title-md text-light-on-surface">Alokasi Aset</h2>
            {allocation.length ? (
              <div className="flex items-center gap-gutter-lg">
                <DonutChart slices={allocation} total={value} label="Donut alokasi aset" />
                <ul className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                  {allocation.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-gutter-sm">
                      <span className="flex min-w-0 items-center gap-gutter-sm font-body text-body-sm text-light-on-surface">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: sliceColor(a.color) }} />
                        <span className="truncate">{a.name}</span>
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface tabular-nums">
                        {formatPercent(a.percent, { decimals: 0 })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="font-body text-body-md text-light-on-surface-variant">Belum ada nilai aset.</p>
            )}
          </article>
        </div>
      )}

      {wallets.length > 0 && (
        <section aria-label="Kas investasi" className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 lg:grid-cols-3">
          {wallets.map((w) => (
            <article key={w.id} className={cn(card, "p-gutter-md")}>
              <h3 className="truncate font-headline text-title-sm text-light-on-surface">{w.name}</h3>
              <p className={line}>
                Nilai investasi <Money value={w.investment!.value} />
              </p>
              <p className={line}>
                Kas belum diinvestasikan <Money value={w.investment!.cash} negativeRed />
              </p>
              {w.investment!.cash < 0 && (
                <p className="mt-gutter-xs font-body text-body-sm text-warning">
                  Pembelian lebih besar dari uang yang tercatat masuk ke dompet ini. Jika uangnya dari rekening bank,
                  catat transfer dari rekening itu ke dompet ini, atau pilih rekening itu di “Sumber dana” saat membeli.
                </p>
              )}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
