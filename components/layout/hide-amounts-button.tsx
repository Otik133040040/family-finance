"use client";

import { useHideAmounts } from "@/components/money/hide-amounts";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export function HideAmountsButton({ className }: { className?: string }) {
  const { hidden, toggle } = useHideAmounts();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={hidden}
      aria-label={hidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
      className={cn(iconButtonClass, className)}
    >
      <Icon name={hidden ? "visibility_off" : "visibility"} className="text-title-lg" />
    </button>
  );
}

export const iconButtonClass =
  "relative inline-flex size-11 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface transition-colors duration-state-change ease-state-change hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal";
