"use client";

import Link from "next/link";
import { useState } from "react";

import { BillSummary } from "@/components/bills/bill-row";
import { Icon } from "@/components/ui/icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Bill } from "@/lib/queries/bills";
import { cn } from "@/lib/utils";
import { iconButtonClass } from "./icon-button";

/** Notifikasi dalam aplikasi: tagihan lewat jatuh tempo atau ≤ 3 hari lagi (F11). */
export function NotificationsButton({ bills, className }: { bills: Bill[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const count = bills.length;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        aria-label={count > 0 ? `Notifikasi, ${count} tagihan segera jatuh tempo` : "Notifikasi"}
        className={cn(iconButtonClass, className)}
      >
        <Icon name="notifications" className="text-title-lg" />
        {count > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-expense px-1 font-label text-[10px] leading-none text-white tabular-nums">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] bg-light-surface-container-lowest p-gutter-md">
        <p className="font-headline text-title-md text-light-on-surface">Notifikasi</p>
        {count === 0 ? (
          <p className="font-body text-body-sm text-light-on-surface-variant">Tidak ada tagihan yang mendesak.</p>
        ) : (
          <ul className="max-h-72 divide-y divide-light-outline-variant overflow-y-auto">
            {bills.map((bill) => (
              <li key={bill.id} className="flex py-gutter-sm">
                <BillSummary bill={bill} />
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/tagihan"
          onClick={() => setOpen(false)}
          className="inline-flex min-h-11 items-center justify-center font-label text-label-md text-light-primary"
        >
          Buka Tagihan
        </Link>
      </PopoverContent>
    </Popover>
  );
}
