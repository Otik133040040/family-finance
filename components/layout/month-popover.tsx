"use client";

import { useState } from "react";

import { Icon } from "@/components/ui/icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { MonthKey } from "@/lib/dates";
import { formatBulan, formatBulanSumbu } from "@/lib/format";
import { cn } from "@/lib/utils";

const item =
  "inline-flex h-11 items-center justify-center rounded-md font-label text-label-lg text-light-on-surface hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40";

/** Nama bulan yang bisa diklik: pilih tahun lalu bulan, tanpa menggeser satu-satu. */
export function MonthPopover({
  selected,
  current,
  min,
  max,
  onSelect,
}: {
  selected: MonthKey;
  current: MonthKey;
  min: MonthKey;
  max: MonthKey;
  onSelect: (month: MonthKey) => void;
}) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(0);
  const minYear = Number(min.slice(0, 4));
  const maxYear = Number(max.slice(0, 4));

  const change = (next: boolean) => {
    if (next) setYear(Number(selected.slice(0, 4)));
    setOpen(next);
  };
  const choose = (month: MonthKey) => {
    setOpen(false);
    if (month !== selected) onSelect(month);
  };

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger
        className="inline-flex h-11 items-center gap-gutter-xs rounded-md px-gutter-xs hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none"
        title="Pilih bulan dan tahun"
      >
        <Icon name="calendar_month" className="text-body-lg text-light-primary" />
        <span className="min-w-[7.5rem] text-center font-label text-label-md tabular-nums text-light-on-surface" aria-live="polite">
          {formatBulan(selected)}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-72 bg-light-surface-container-lowest" aria-label="Pilih bulan dan tahun">
        <label className="flex items-center justify-between gap-gutter-md font-label text-label-lg text-light-on-surface">
          Tahun
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="h-11 min-w-28 rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md tabular-nums focus:ring-2 focus:ring-brand-teal focus:outline-none"
          >
            {Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-3 gap-gutter-xs">
          {Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`).map((month) => (
            <button
              key={month}
              type="button"
              aria-label={formatBulan(month)}
              aria-current={month === selected ? "date" : undefined}
              disabled={month < min || month > max}
              onClick={() => choose(month)}
              className={cn(item, month === selected && "bg-light-primary text-light-on-primary hover:bg-light-primary")}
            >
              {formatBulanSumbu(month)}
            </button>
          ))}
        </div>
        {selected !== current && (
          <button type="button" onClick={() => choose(current)} className={cn(item, "bg-brand-teal-soft text-light-primary")}>
            Bulan ini
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
