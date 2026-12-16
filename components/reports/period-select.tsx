"use client";

import { useRouter } from "next/navigation";

import { MonthPopover } from "@/components/layout/month-popover";
import { addMonths, type MonthKey } from "@/lib/dates";

/** Lompat langsung ke bulan atau tahun laporan. */
export function PeriodSelect({ kind, value, current }: { kind: "month" | "year"; value: string; current: MonthKey }) {
  const router = useRouter();
  const go = (query: string) => router.push(`/laporan?${query}`, { scroll: false });

  if (kind === "month") {
    return (
      <MonthPopover
        selected={value}
        current={current}
        min={addMonths(current, -120)}
        max={current}
        onSelect={(month) => go(`bulan=${month}`)}
      />
    );
  }

  const thisYear = Number(current.slice(0, 4));
  return (
    <select
      aria-label="Pilih tahun"
      value={value}
      onChange={(e) => go(`periode=tahun&tahun=${e.target.value}`)}
      className="h-11 min-w-[8.5rem] bg-transparent text-center font-label text-label-md text-light-on-surface tabular-nums focus:ring-2 focus:ring-brand-teal focus:outline-none"
    >
      {Array.from({ length: 11 }, (_, i) => thisYear - i).map((y) => (
        <option key={y} value={y}>
          Tahun {y}
        </option>
      ))}
    </select>
  );
}
