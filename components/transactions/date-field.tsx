"use client";

import { id } from "date-fns/locale";
import { useState } from "react";

import { Calendar } from "@/components/ui/calendar";
import { Icon } from "@/components/ui/icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { DateKey } from "@/lib/dates";
import { formatTanggal, formatTanggalPendek } from "@/lib/format";
import { cn } from "@/lib/utils";

// Kalender hanya memakai tanggal kalender (tanpa zona waktu): DateKey ↔ Date lokal tengah hari.
const toDate = (key: DateKey) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
const toKey = (date: Date): DateKey =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function DateField({
  value,
  today,
  onChange,
  short,
  className,
}: {
  value: DateKey;
  today: DateKey;
  onChange: (value: DateKey) => void;
  short?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const noon = `${value}T12:00:00+07:00`;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger type="button" aria-label={`Tanggal ${formatTanggal(noon)}`} className={cn(className)}>
        <Icon name="calendar_today" className="text-body-lg text-light-primary" />
        <span className="truncate tabular-nums">
          {value === today ? "Hari ini" : short ? formatTanggalPendek(noon) : formatTanggal(noon)}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="center">
        <Calendar
          mode="single"
          locale={id}
          selected={toDate(value)}
          defaultMonth={toDate(value)}
          disabled={{ after: toDate(today) }}
          onSelect={(date) => {
            if (!date) return;
            onChange(toKey(date));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
