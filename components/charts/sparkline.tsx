"use client";

import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";

import type { MonthKey } from "@/lib/dates";
import { formatBulanSumbu } from "@/lib/format";
import { DESKTOP_QUERY, useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

/** Grafik mini kekayaan bersih 6 bulan (HP). */
export function Sparkline({ data }: { data: { month: MonthKey; value: number }[] }) {
  const last = data.at(-1)?.month;
  // Disembunyikan CSS di desktop: jangan diukur/digambar (Recharts memperingatkan ukuran 0).
  const desktop = useMediaQuery(DESKTOP_QUERY, false);
  if (desktop) return null;
  return (
    <div role="img" aria-label="Grafik tren kekayaan bersih 6 bulan terakhir">
      <div className="h-16 w-full">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 64 }}>
          <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
            <YAxis hide domain={["dataMin", "dataMax"]} />
            <Area
              type="monotone"
              dataKey="value"
              baseValue="dataMin"
              stroke="var(--color-brand-teal)"
              strokeWidth={2.5}
              fill="var(--color-brand-teal)"
              fillOpacity={0.14}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-gutter-xs flex justify-between font-label text-label-sm text-light-on-surface-variant">
        {data.map((d) => (
          <span key={d.month} className={cn(d.month === last && "text-light-primary")}>
            {formatBulanSumbu(d.month)}
          </span>
        ))}
      </div>
    </div>
  );
}
