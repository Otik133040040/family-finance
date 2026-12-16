"use client";

import { formatRupiah, formatRupiahCompact, HIDDEN_AMOUNT, type AmountSign } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useHideAmounts } from "./hide-amounts";

const SIGN_COLOR: Record<AmountSign, string> = {
  income: "text-income",
  expense: "text-expense",
  transfer: "text-transfer",
};

type MoneyProps = {
  value: number;
  /** income → +Rp (hijau), expense → -Rp (merah), transfer → tanpa tanda (biru). */
  sign?: AmountSign;
  compact?: boolean;
  /** Warnai sesuai tanda (default true bila `sign` diisi). */
  colored?: boolean;
  /** Merah bila nilainya negatif (mis. Sisa bulan ini). */
  negativeRed?: boolean;
  className?: string;
};

/** Satu-satunya cara menampilkan nominal di UI (AGENTS aturan 3). */
export function Money({ value, sign, compact, colored = Boolean(sign), negativeRed, className }: MoneyProps) {
  const { hidden } = useHideAmounts();
  const text = hidden
    ? HIDDEN_AMOUNT
    : compact
      ? formatRupiahCompact(value)
      : formatRupiah(value, { sign });

  return (
    <span
      className={cn(
        "tabular-nums whitespace-nowrap",
        colored && sign && SIGN_COLOR[sign],
        negativeRed && value < 0 && "text-expense",
        className,
      )}
      aria-label={hidden ? "Nominal disembunyikan" : undefined}
    >
      {text}
    </span>
  );
}
