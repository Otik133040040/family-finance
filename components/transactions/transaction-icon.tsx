import { Icon } from "@/components/ui/icon";
import { categoryTone } from "@/lib/categories";
import type { TransactionItem } from "@/lib/transactions";
import { cn } from "@/lib/utils";

export function TransactionIcon({ item }: { item: TransactionItem }) {
  const transfer = item.type === "transfer";
  const tone = transfer
    ? "bg-transfer-container text-transfer"
    : item.type === "income" && !item.categoryColor
      ? "bg-income-container text-income"
      : categoryTone(item.categoryColor);
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md", tone)}>
      <Icon name={transfer ? "swap_horiz" : (item.categoryIcon ?? "category")} className="text-title-md" />
    </span>
  );
}
