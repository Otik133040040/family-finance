"use client";

import Link from "next/link";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { NavLink } from "./nav-link";
import { ADD_TRANSACTION_HREF, type NavItem } from "./nav-items";

const LEFT: NavItem[] = [
  { href: "/", label: "Beranda", icon: "home", monthAware: true },
  { href: "/transaksi", label: "Transaksi", icon: "receipt_long", monthAware: true },
];
const RIGHT: NavItem[] = [
  { href: "/anggaran", label: "Anggaran", icon: "pie_chart", monthAware: true },
  { href: "/lainnya", label: "Lainnya", icon: "grid_view" },
];

/** HP (< 768px): Beranda · Transaksi · (+) · Anggaran · Lainnya. */
export function BottomNav() {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-light-outline-variant bg-light-surface-container-lowest px-gutter-sm pt-gutter-sm pb-[max(var(--spacing-gutter-md),env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-end">
        {LEFT.map((item) => (
          <Tab key={item.href} item={item} />
        ))}
        <Link href={ADD_TRANSACTION_HREF} aria-label="Tambah transaksi" className="flex flex-col items-center">
          <span className="-mt-6 flex size-14 items-center justify-center rounded-full bg-brand-teal text-light-on-primary shadow-fab transition-transform duration-state-change active:scale-95">
            <Icon name="add" className="text-headline-lg" />
          </span>
        </Link>
        {RIGHT.map((item) => (
          <Tab key={item.href} item={item} />
        ))}
      </div>
    </nav>
  );
}

function Tab({ item }: { item: NavItem }) {
  return (
    <NavLink
      item={item}
      classFor={(active) =>
        cn(
          "flex min-h-11 flex-col items-center gap-gutter-xs transition-colors duration-state-change ease-state-change",
          active ? "text-light-primary" : "text-light-on-surface-variant hover:text-light-on-surface",
        )
      }
    >
      {(active) => (
        <>
          <Icon name={item.icon} filled={active} className={cn("text-headline-md", active && "text-brand-teal")} />
          <span className="font-label text-label-sm">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}
