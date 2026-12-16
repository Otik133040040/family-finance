import type { ReactNode } from "react";

import type { MonthKey } from "@/lib/dates";
import { MonthPicker } from "./month-picker";

/**
 * Judul halaman. Di HP/tablet juga memuat pemilih bulan (desktop memakai top bar).
 * `month` diisi hanya untuk halaman berbasis bulan.
 */
export function PageHeader({
  title,
  description,
  currentMonth,
  actions,
}: {
  title: string;
  description?: ReactNode;
  currentMonth?: MonthKey;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
      <div className="min-w-0">
        <h1 className="font-headline text-headline-lg text-light-on-surface">{title}</h1>
        {description && <p className="font-body text-body-md text-light-on-surface-variant">{description}</p>}
      </div>
      {(currentMonth || actions) && (
        <div className="flex items-center gap-gutter-sm">
          {currentMonth && <MonthPicker currentMonth={currentMonth} className="lg:hidden" />}
          {actions}
        </div>
      )}
    </header>
  );
}
