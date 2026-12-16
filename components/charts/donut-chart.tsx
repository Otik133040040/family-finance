"use client";

import { Cell, Pie, PieChart, Tooltip } from "recharts";

import { useHideAmounts } from "@/components/money/hide-amounts";
import type { CategorySlice } from "@/lib/calc/dashboard";
import { formatRupiah, formatRupiahCompact, HIDDEN_AMOUNT } from "@/lib/format";
import { sliceColor } from "./slice-color";

/** Donut pengeluaran per kategori dengan total di tengah. */
export function DonutChart({
  slices,
  total,
  label = "Donut pengeluaran per kategori",
}: {
  slices: CategorySlice[];
  total: number;
  label?: string;
}) {
  const { hidden } = useHideAmounts();
  return (
    <div className="relative size-32 shrink-0" role="img" aria-label={label}>
      <PieChart width={128} height={128}>
        <Pie
          data={slices}
          dataKey="amount"
          nameKey="name"
          innerRadius={44}
          outerRadius={62}
          paddingAngle={slices.length > 1 ? 2 : 0}
          startAngle={90}
          endAngle={-270}
          stroke="none"
          isAnimationActive={false}
        >
          {slices.map((s) => (
            <Cell key={s.id} fill={sliceColor(s.color)} />
          ))}
        </Pie>
        <Tooltip
          wrapperStyle={{ zIndex: 10 }}
          formatter={(value, name) => [hidden ? HIDDEN_AMOUNT : formatRupiah(Number(value)), name]}
        />
      </PieChart>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-label text-label-sm text-light-on-surface-variant">Total</span>
        <span className="font-headline text-title-sm text-light-on-surface tabular-nums">
          {hidden ? "•••" : formatRupiahCompact(total, { prefix: false })}
        </span>
      </div>
    </div>
  );
}
