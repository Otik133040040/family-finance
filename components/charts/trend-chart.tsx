"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useHideAmounts } from "@/components/money/hide-amounts";
import type { MonthKey } from "@/lib/dates";
import { formatBulanPendek, formatBulanSumbu, formatRupiah, formatRupiahCompact, HIDDEN_AMOUNT } from "@/lib/format";
import { DESKTOP_QUERY, useMediaQuery } from "@/lib/use-media-query";

const SERIES = [
  { key: "income", label: "Pemasukan", color: "var(--color-income)" },
  { key: "expense", label: "Pengeluaran", color: "var(--color-expense)" },
] as const;
const tick = { fontSize: 11, fill: "var(--color-light-on-surface-variant)" };

export function TrendChart({ data }: { data: { month: MonthKey; income: number; expense: number }[] }) {
  const { hidden } = useHideAmounts();
  const reference = data.at(-1)?.month;
  const desktop = useMediaQuery(DESKTOP_QUERY, true);
  if (!desktop) return null;
  return (
    <div className="h-56 w-full" role="img" aria-label="Grafik tren pemasukan dan pengeluaran 12 bulan">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 640, height: 224 }}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-light-outline-variant)" />
          <XAxis
            dataKey="month"
            tickFormatter={(m: MonthKey) => formatBulanSumbu(m, reference)}
            tickLine={false}
            axisLine={false}
            interval={0}
            tick={tick}
          />
          <YAxis
            width={64}
            tickLine={false}
            axisLine={false}
            tick={tick}
            tickFormatter={(v: number) => (hidden ? "•••" : formatRupiahCompact(v, { prefix: false }))}
          />
          <Tooltip
            labelFormatter={(m) => formatBulanPendek(String(m) as MonthKey)}
            formatter={(value, name) => [hidden ? HIDDEN_AMOUNT : formatRupiah(Number(value)), name]}
          />
          {SERIES.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
