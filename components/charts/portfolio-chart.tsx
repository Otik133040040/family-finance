"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { useHideAmounts } from "@/components/money/hide-amounts";
import type { MonthKey } from "@/lib/dates";
import { formatBulanSumbu, formatRupiah, HIDDEN_AMOUNT } from "@/lib/format";

/** Riwayat nilai portofolio 6 bulan. */
export function PortfolioChart({ data }: { data: { month: MonthKey; value: number }[] }) {
  const { hidden } = useHideAmounts();
  const rows = data.map((d) => ({ label: formatBulanSumbu(d.month), value: d.value }));
  return (
    <div className="h-48 w-full" role="img" aria-label="Grafik riwayat nilai portofolio 6 bulan terakhir">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 192 }}>
        <AreaChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: 16 }}>
          <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 11 }} />
          <YAxis hide domain={[0, "dataMax"]} />
          <Tooltip formatter={(value) => [hidden ? HIDDEN_AMOUNT : formatRupiah(Number(value)), "Nilai"]} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--color-brand-teal)"
            strokeWidth={2.5}
            fill="var(--color-brand-teal)"
            fillOpacity={0.14}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
