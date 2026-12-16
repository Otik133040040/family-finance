import { Money } from "@/components/money/money";
import { Icon } from "@/components/ui/icon";
import { categoryTone } from "@/lib/categories";
import { formatJatuhTempo } from "@/lib/format";
import type { Bill } from "@/lib/queries/bills";
import { cn } from "@/lib/utils";

const DUE_TONE = { overdue: "text-expense", soon: "text-warning", later: "text-light-on-surface-variant" };

/** Teks jatuh tempo: merah bila lewat, oranye bila ≤ 3 hari (F11). */
export function dueLabel(bill: Pick<Bill, "nextDueDate" | "status">) {
  const text = formatJatuhTempo(`${bill.nextDueDate}T12:00:00+07:00`);
  return bill.status === "overdue" ? `Terlambat · ${text}` : text;
}

export function BillSummary({ bill }: { bill: Bill }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-gutter-md">
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md", categoryTone(bill.color))}>
        <Icon name={bill.icon} className="text-title-md" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-headline text-title-sm text-light-on-surface">{bill.name}</span>
        <span className={cn("block font-body text-body-sm", DUE_TONE[bill.status])}>{dueLabel(bill)}</span>
      </span>
      <Money value={bill.amount} className="font-headline text-title-sm text-light-on-surface" />
    </span>
  );
}
