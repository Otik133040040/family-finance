import { Money } from "@/components/money/money";
import { Icon } from "@/components/ui/icon";
import type { BudgetLevel, BudgetRow } from "@/lib/calc/budget";
import { categoryTone } from "@/lib/categories";
import { cn } from "@/lib/utils";

const card =
  "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";

const LEVEL: Record<BudgetLevel, { badge: string; bar: string; text: string }> =
  {
    normal: {
      badge: "bg-brand-teal-soft text-light-primary",
      bar: "bg-brand-teal",
      text: "text-light-on-surface-variant",
    },
    near: {
      badge: "bg-warning-container text-on-warning-container",
      bar: "bg-warning",
      text: "text-warning",
    },
    over: {
      badge: "bg-expense-container text-on-expense-container",
      bar: "bg-expense",
      text: "text-expense",
    },
  };

function StatusText({ row }: { row: BudgetRow }) {
  const { percent, level, remaining } = row.status!;
  if (level === "over") {
    if (remaining === 0) return <>Batas anggaran tercapai</>;
    return (
      <>
        Melebihi batas <Money value={-remaining} />
      </>
    );
  }
  return (
    <>
      Tersisa <Money value={remaining} />
      {level === "near" &&
        (percent >= 85 ? " · Hampir penuh" : " · Mendekati batas")}
    </>
  );
}

export function BudgetList({ rows }: { rows: BudgetRow[] }) {
  return (
    <ul className="flex flex-col gap-gutter-md">
      {rows.map((row) => {
        const level = row.status && LEVEL[row.status.level];
        return (
          <li
            key={row.id}
            className={cn(
              card,
              "flex flex-col gap-gutter-sm p-gutter-md lg:p-gutter-lg",
            )}
          >
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex min-w-0 items-center gap-gutter-md">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-md",
                    categoryTone(row.color),
                  )}
                >
                  <Icon name={row.icon} className="text-title-md" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-headline text-title-sm text-light-on-surface">
                    {row.name}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {row.amount === null ? (
                      <>
                        Terpakai <Money value={row.spent} />
                      </>
                    ) : (
                      <>
                        <Money value={row.spent} /> /{" "}
                        <Money value={row.amount} />
                      </>
                    )}
                  </p>
                </div>
              </div>
              {row.status && level && (
                <span
                  className={cn(
                    "rounded-full px-gutter-sm py-gutter-xs font-label text-label-sm tabular-nums",
                    level.badge,
                  )}
                >
                  {row.status.percent}%
                </span>
              )}
            </div>
            {row.status && level ? (
              <>
                <div
                  role="progressbar"
                  aria-label={`Pemakaian anggaran ${row.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(row.status.percent, 100)}
                  aria-valuetext={`${row.status.percent}%`}
                  className="h-2.5 w-full overflow-hidden rounded-full bg-light-surface-container"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-[250ms]",
                      level.bar,
                    )}
                    style={{ width: `${Math.min(row.status.percent, 100)}%` }}
                  />
                </div>
                <p
                  className={cn(
                    "font-body text-body-sm tabular-nums",
                    level.text,
                  )}
                >
                  <StatusText row={row} />
                </p>
              </>
            ) : (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Belum ada anggaran
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
