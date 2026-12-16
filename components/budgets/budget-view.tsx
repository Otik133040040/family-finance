import { getBudgetPage } from "@/lib/queries/budgets";
import type { MonthKey } from "@/lib/dates";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { BudgetActions } from "./budget-actions";
import { BudgetList } from "./budget-list";
import { EnvelopeCard } from "./envelope-card";

/** HP/tablet: alokasi di atas; desktop: kategori di kiri, amplop di kanan. */
export async function BudgetView({ month }: { month: MonthKey }) {
  const data = await getBudgetPage(month);
  const budgeted = data.rows.filter((r) => r.amount !== null).length;

  return (
    <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
      <section
        aria-labelledby="alokasi"
        className="flex min-w-0 flex-col gap-gutter-md lg:order-2 lg:col-span-5"
      >
        <h2
          id="alokasi"
          className="font-headline text-title-lg text-light-on-surface"
        >
          Amplop Alokasi Gaji
        </h2>
        <EnvelopeCard
          income={data.income}
          envelopes={data.envelopes}
          allocation={data.allocation}
          canEdit={data.isOwner}
        />
      </section>

      <section
        aria-labelledby="kategori"
        className="flex min-w-0 flex-col gap-gutter-md lg:col-span-7"
      >
        <div className="flex items-center justify-between gap-gutter-md">
          <h2
            id="kategori"
            className="font-headline text-title-lg text-light-on-surface"
          >
            Anggaran per Kategori
          </h2>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {budgeted} kategori
          </span>
        </div>
        <BudgetActions
          month={month}
          items={data.editable.map(({ id, name, amount }) => ({
            id,
            name,
            amount,
          }))}
        />
        {data.rows.length ? (
          <BudgetList rows={data.rows} />
        ) : (
          <div className="flex flex-col items-center gap-gutter-sm rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center">
            <Icon
              name="pie_chart"
              className="text-display-lg text-brand-teal"
            />
            <p className="font-headline text-title-md text-light-on-surface">
              Belum ada anggaran
            </p>
            <p className="max-w-sm font-body text-body-md text-light-on-surface-variant">
              Atur batas pengeluaran per kategori, atau salin dari bulan lalu.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export function BudgetSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12"
      aria-busy="true"
      aria-label="Memuat anggaran"
    >
      <Skeleton className="h-64 rounded-lg lg:order-2 lg:col-span-5" />
      <div className="flex flex-col gap-gutter-md lg:col-span-7">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
