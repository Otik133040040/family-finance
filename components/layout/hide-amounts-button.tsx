"use client";

import { useHideAmounts } from "@/components/money/hide-amounts";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { iconButtonClass } from "./icon-button";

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

