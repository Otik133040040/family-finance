import { sliceColor } from "@/components/charts/slice-color";
import { Money } from "@/components/money/money";
import { byCategory, byMember, byMonth, byWallet, change, totalsOf, type Change, type Period } from "@/lib/calc/report";
import { formatBulanSumbu, formatPercent } from "@/lib/format";
import { transactionsBetween } from "@/lib/queries/report";
import { cn } from "@/lib/utils";

const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";
const title = "font-headline text-title-md text-light-on-surface";
const muted = "font-body text-body-sm text-light-on-surface-variant";
const amountClass = "font-headline text-title-sm text-light-on-surface";

/** "+12% dari November 2026"; `goodWhenUp` menentukan warna. */
function Delta({ value, label, goodWhenUp }: { value: Change; label: string; goodWhenUp: boolean }) {
  if (value.amount === 0) return <p className={muted}>Sama dengan {label}</p>;
  const good = value.amount > 0 === goodWhenUp;
  return (
    <p className={muted}>
      <span className={cn("tabular-nums", good ? "text-income" : "text-expense")}>
        {value.amount > 0 ? "Naik" : "Turun"}{" "}
        {value.percent === null ? <Money value={Math.abs(value.amount)} /> : formatPercent(Math.abs(value.percent))}
      </span>{" "}
      dari {label}
    </p>
  );
}

/** Daftar kategori dengan batang proporsi terhadap total periode. */
function Categories({
  heading,
  lines,
  total,
  previousLabel,
}: {
  heading: string;
  lines: ReturnType<typeof byCategory>;
  total: number;
  previousLabel: string;
}) {
  return (
    <article className={cn(card, "min-w-0 p-gutter-lg")}>
      <h2 className={cn(title, "mb-gutter-md")}>{heading}</h2>
      {lines.length === 0 ? (
        <p className={muted}>Belum ada data.</p>
      ) : (
        <ul className="flex flex-col gap-gutter-md">
          {lines.map((l) => (
            <li key={l.id}>
              <div className="flex items-baseline justify-between gap-gutter-sm">
                <span className="min-w-0 truncate font-body text-body-md text-light-on-surface">{l.name}</span>
                <Money value={l.amount} className={amountClass} />
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-light-surface-container" aria-hidden="true">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${total ? (l.amount / total) * 100 : 0}%`, background: sliceColor(l.color) }}
                />
              </div>
              <p className={cn(muted, "tabular-nums")}>
                {formatPercent(total ? (l.amount / total) * 100 : null, { decimals: 0 })} · {previousLabel}:{" "}
                <Money value={l.previous} />
              </p>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function Table({
  heading,
  columns,
  rows,
}: {
  heading: string;
  columns: string[];
  rows: { id: string; name: string; values: number[] }[];
}) {
  return (
    <article className={cn(card, "min-w-0 p-gutter-lg")}>
      <h2 className={cn(title, "mb-gutter-sm")}>{heading}</h2>
      {rows.length === 0 ? (
        <p className={muted}>Belum ada data.</p>
      ) : (
        // Tabel lebar digeser di dalam kartunya, bukan seluruh halaman.
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={heading}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-light-outline-variant">
                {columns.map((c, i) => (
                  <th
                    key={c}
                    scope="col"
                    className={cn("py-gutter-xs font-label text-label-md text-light-on-surface-variant", i && "pl-gutter-md text-right")}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row" className="py-gutter-sm font-body text-body-md font-normal whitespace-nowrap text-light-on-surface">
                    {r.name}
                  </th>
                  {r.values.map((v, i) => (
                    <td key={i} className="py-gutter-sm pl-gutter-md text-right">
                      <Money value={v} negativeRed className="font-body text-body-md text-light-on-surface" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

export async function ReportView({ period }: { period: Period }) {
  const all = await transactionsBetween(period.previousStart, period.end);
  const startMs = period.start.getTime();
  const rows = all.filter((r) => Date.parse(r.occurredAt) >= startMs);
  const previousRows = all.filter((r) => Date.parse(r.occurredAt) < startMs);

  const totals = totalsOf(rows);
  const before = totalsOf(previousRows);
  const summary = [
    { label: "Pemasukan", value: totals.income, delta: change(totals.income, before.income), goodWhenUp: true },
    { label: "Pengeluaran", value: totals.expense, delta: change(totals.expense, before.expense), goodWhenUp: false },
    { label: "Sisa", value: totals.balance, delta: change(totals.balance, before.balance), goodWhenUp: true },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section aria-label="Ringkasan periode" className="grid grid-cols-1 gap-gutter-md md:grid-cols-3">
        {summary.map((s) => (
          <article key={s.label} className={cn(card, "p-gutter-lg")}>
            <p className="font-label text-label-md text-light-on-surface-variant">{s.label}</p>
            <Money value={s.value} negativeRed className="font-headline text-headline-md text-light-on-surface" />
            <Delta value={s.delta} label={period.previousLabel} goodWhenUp={s.goodWhenUp} />
          </article>
        ))}
      </section>

      {period.kind === "year" && (
        <Table
          heading="Per bulan"
          columns={["Bulan", "Pemasukan", "Pengeluaran", "Sisa"]}
          rows={byMonth(rows, period.key).map((m) => ({
            id: m.month,
            name: formatBulanSumbu(m.month),
            values: [m.income, m.expense, m.balance],
          }))}
        />
      )}

      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-2">
        <Categories
          heading="Pengeluaran per kategori"
          lines={byCategory(rows, previousRows, "expense")}
          total={totals.expense}
          previousLabel={period.previousLabel}
        />
        <Categories
          heading="Pemasukan per kategori"
          lines={byCategory(rows, previousRows, "income")}
          total={totals.income}
          previousLabel={period.previousLabel}
        />
        <Table
          heading="Per anggota"
          columns={["Anggota", "Pemasukan", "Pengeluaran"]}
          rows={byMember(rows).map((m) => ({ id: m.id, name: m.name, values: [m.income, m.expense] }))}
        />
        <Table
          heading="Per dompet"
          columns={["Dompet", "Masuk", "Keluar", "Transfer masuk", "Transfer keluar"]}
          rows={byWallet(rows).map((w) => ({
            id: w.id,
            name: w.name,
            values: [w.income, w.expense, w.transferIn, w.transferOut],
          }))}
        />
      </div>
    </div>
  );
}
