"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { AskAiButton } from "@/components/ai/ask-ai-button";
import { Icon } from "@/components/ui/icon";
import type { MonthKey } from "@/lib/dates";
import type { Bill } from "@/lib/queries/bills";
import { HideAmountsButton } from "./hide-amounts-button";
import { AccountMenu } from "./account-menu";
import type { AvatarMember } from "./member-avatars";
import { MonthPicker } from "./month-picker";
import { ADD_TRANSACTION_HREF } from "./nav-items";
import { NotificationsButton } from "./notifications-button";

/** Tablet & desktop (≥ 768px): cari, pemilih bulan, sembunyikan saldo, notifikasi, menu akun, tambah. */
export function TopBar({
  familyName,
  memberName,
  members,
  currentMonth,
  dueBills,
}: {
  familyName: string;
  memberName: string;
  members: AvatarMember[];
  currentMonth: MonthKey;
  dueBills: Bill[];
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const q = searchParams.get("q") ?? "";

  // Cari tanpa kehilangan bulan & filter yang sedang dipakai.
  const search = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams(pathname === "/transaksi" ? searchParams : undefined);
    const month = searchParams.get("bulan");
    if (month) params.set("bulan", month);
    const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    if (value) params.set("q", value);
    else params.delete("q");
    params.delete("halaman");
    params.delete("id");
    const qs = params.toString();
    router.push(qs ? `/transaksi?${qs}` : "/transaksi");
  };
  return (
    <header className="sticky top-0 z-20 hidden flex-wrap items-center justify-between gap-gutter-md border-b border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-gutter-md md:flex lg:px-gutter-xl">
      <div className="flex min-w-[200px] max-w-xl flex-1 items-center gap-gutter-md">
        <form action="/transaksi" onSubmit={search} role="search" className="relative flex-1">
          <Icon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-title-md text-light-on-surface-variant"
          />
          <input
            type="search"
            name="q"
            defaultValue={q}
            key={q}
            placeholder="Cari transaksi, kategori, catatan..."
            aria-label="Cari transaksi"
            className="h-11 w-full rounded-md border border-light-outline-variant bg-light-surface-container-low pr-gutter-md pl-10 font-body text-body-md text-light-on-surface focus:ring-2 focus:ring-brand-teal focus:outline-none"
          />
        </form>
        <MonthPicker currentMonth={currentMonth} className="hidden lg:inline-flex" />
      </div>

      <div className="flex items-center gap-gutter-md">
        <AskAiButton variant="topbar" />
        <HideAmountsButton />
        <NotificationsButton bills={dueBills} />
        <AccountMenu members={members} name={memberName} familyName={familyName} />
        <Link
          href={ADD_TRANSACTION_HREF}
          className="hidden h-11 shrink-0 items-center justify-center gap-gutter-xs rounded-md bg-light-primary px-gutter-lg text-light-on-primary shadow-sm transition-opacity duration-state-change hover:opacity-90 lg:inline-flex"
        >
          <Icon name="add" className="text-title-md" />
          <span className="font-label text-label-lg">Tambah Transaksi</span>
        </Link>
      </div>
    </header>
  );
}
