import Link from "next/link";

import { Icon } from "@/components/ui/icon";
import type { Period } from "@/lib/calc/report";
import { currentMonthKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { PeriodSelect } from "./period-select";

const arrow =
  "inline-flex size-11 items-center justify-center rounded-md text-light-on-surface hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none";

/** Bulanan/Tahunan, pemilih periode, dan unduh CSV. */
export function PeriodBar({ period }: { period: Period }) {
  const tab = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-11 items-center rounded-md px-gutter-lg font-label text-label-lg",
        active ? "bg-light-primary text-light-on-primary" : "text-light-on-surface-variant",
      )}
    >
      {label}
    </Link>
  );
  const step = (query: string | null, icon: string, label: string) =>
    query ? (
      <Link href={`/laporan?${query}`} scroll={false} aria-label={label} className={arrow}>
        <Icon name={icon} className="text-title-lg" />
      </Link>
    ) : (
      <span aria-hidden="true" className={cn(arrow, "pointer-events-none opacity-40")}>
        <Icon name={icon} className="text-title-lg" />
      </span>
    );

  return (
    <div className="flex flex-wrap items-center gap-gutter-md">
      <nav aria-label="Jenis periode" className="flex rounded-md bg-light-surface-container-low">
        {tab("/laporan", "Bulanan", period.kind === "month")}
        {tab("/laporan?periode=tahun", "Tahunan", period.kind === "year")}
      </nav>
      <div className="inline-flex items-center rounded-md border border-light-outline-variant bg-light-surface-container-low">
        {step(period.previous, "chevron_left", "Periode sebelumnya")}
        <PeriodSelect kind={period.kind} value={period.key} current={currentMonthKey()} />
        {step(period.next, "chevron_right", "Periode berikutnya")}
      </div>
      {/* <a> biasa: unduhan file, bukan navigasi halaman. */}
      <a
        href={`/laporan/csv?${period.kind === "year" ? `periode=tahun&tahun=${period.key}` : `bulan=${period.key}`}`}
        download
        className="inline-flex h-11 items-center gap-gutter-xs rounded-md bg-brand-teal-soft px-gutter-lg font-label text-label-lg text-light-primary"
      >
        <Icon name="arrow_downward" className="text-title-md" /> Unduh CSV
      </a>
    </div>
  );
}
