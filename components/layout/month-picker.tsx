"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Icon } from "@/components/ui/icon";
import { addMonths, isValidMonthKey, monthDiff, type MonthKey } from "@/lib/dates";
import { formatBulan } from "@/lib/format";
import { cn } from "@/lib/utils";
import { monthMaxOffset } from "./nav-items";

/** Batas mundur pemilih bulan. */
const MAX_MONTHS_BACK = 120;

/** Bulan terpilih dari ?bulan=, dibatasi sampai `current + maxOffset` (sama dengan parseMonthParam di server). */
export function resolveMonth(raw: string | null, current: MonthKey, maxOffset: number): MonthKey {
  if (!isValidMonthKey(raw)) return current;
  const max = addMonths(current, maxOffset);
  return monthDiff(raw, max) < 0 ? max : raw;
}

export function useSelectedMonth(currentMonth: MonthKey) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const maxOffset = monthMaxOffset(pathname);
  const selected = resolveMonth(searchParams.get("bulan"), currentMonth, maxOffset ?? 0);
  return { pathname, searchParams, maxOffset, selected };
}

/**
 * ‹ Desember 2026 › — mengubah ?bulan= di URL (PRD §7.1).
 * Hanya tampil di Beranda, Transaksi (maks bulan berjalan), dan Anggaran (maks +1 bulan).
 */
export function MonthPicker({ currentMonth, className }: { currentMonth: MonthKey; className?: string }) {
  const router = useRouter();
  const { pathname, searchParams, maxOffset, selected } = useSelectedMonth(currentMonth);
  if (maxOffset === null) return null;

  const max = addMonths(currentMonth, maxOffset);
  const min = addMonths(currentMonth, -MAX_MONTHS_BACK);
  const canNext = monthDiff(selected, max) > 0;
  const canPrev = monthDiff(min, selected) > 0;

  const go = (month: MonthKey) => {
    const params = new URLSearchParams(searchParams);
    if (month === currentMonth) params.delete("bulan");
    else params.set("bulan", month);
    params.delete("halaman");
    params.delete("id");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const arrow =
    "inline-flex size-11 items-center justify-center rounded-md text-light-on-surface transition-colors duration-state-change hover:bg-light-surface-container disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal";

  return (
    <div
      role="group"
      aria-label="Pilih bulan"
      className={cn(
        "inline-flex shrink-0 items-center rounded-md border border-light-outline-variant bg-light-surface-container-low",
        className,
      )}
    >
      <button type="button" className={arrow} onClick={() => go(addMonths(selected, -1))} disabled={!canPrev} aria-label="Bulan sebelumnya">
        <Icon name="chevron_left" className="text-title-lg" />
      </button>
      <span className="inline-flex items-center gap-gutter-xs px-gutter-xs" aria-live="polite">
        <Icon name="calendar_month" className="text-body-lg text-light-primary" />
        <span className="min-w-[7.5rem] text-center font-label text-label-md tabular-nums text-light-on-surface">
          {formatBulan(selected)}
        </span>
      </span>
      <button type="button" className={arrow} onClick={() => go(addMonths(selected, 1))} disabled={!canNext} aria-label="Bulan berikutnya">
        <Icon name="chevron_right" className="text-title-lg" />
      </button>
    </div>
  );
}
