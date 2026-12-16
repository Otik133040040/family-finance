"use client";

import { useSyncExternalStore } from "react";

import { Icon } from "@/components/ui/icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { NavLink } from "./nav-link";
import { MAIN_NAV, SETTINGS_NAV, type NavItem } from "./nav-items";

const STORAGE_KEY = "dk:sidebar-closed";
const EVENT = "dk:sidebar-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

function readClosed() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function setClosed(value: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
  } catch {
    // localStorage tidak tersedia (mode privat): abaikan.
  }
  window.dispatchEvent(new Event(EVENT));
}

/**
 * Tablet (md): rail ikon 80px dengan tooltip. Desktop (lg): sidebar penuh 256px,
 * bisa ditutup menjadi rail yang sama; pilihan disimpan di perangkat.
 */
export function Sidebar({ familyName }: { familyName: string }) {
  const closed = useSyncExternalStore(subscribe, readClosed, () => false);
  return (
    <aside className={cn("sticky top-0 hidden h-dvh w-20 shrink-0 flex-col border-r border-light-outline-variant bg-light-surface-container-lowest md:flex", !closed && "lg:w-64")}>
      <div className={cn("flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-xl shrink-0", !closed && "lg:justify-start")}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand-teal text-light-on-primary">
          <Icon name="account_balance_wallet" className="text-headline-md" />
        </span>
        <div className={cn("hidden min-w-0 flex-1", !closed && "lg:block")}>
          <p className="truncate font-headline text-title-sm text-light-on-surface">Dompet Keluarga</p>
          <p className="truncate font-body text-body-sm text-light-on-surface-variant">{familyName}</p>
        </div>
        {!closed && <ToggleButton closed={false} />}
      </div>
      {closed && <ToggleButton closed />}

      {/* Hanya daftar menu yang bergulir; logo dan tombol tutup tetap di atas. */}
      <nav
        aria-label="Menu utama"
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-gutter-xs overflow-y-auto px-gutter-md pb-gutter-xl [scrollbar-width:none]",
          !closed && "lg:[scrollbar-width:thin]",
        )}
      >
        {MAIN_NAV.map((item) => (
          <SidebarLink key={item.href} item={item} closed={closed} />
        ))}
        <SidebarLink item={SETTINGS_NAV} closed={closed} className="mt-auto" />
      </nav>
    </aside>
  );
}

/** Hanya di desktop: tablet selalu rail. */
function ToggleButton({ closed }: { closed: boolean }) {
  const label = closed ? "Buka sidebar" : "Tutup sidebar";
  return (
    <button
      type="button"
      onClick={() => setClosed(!closed)}
      aria-label={label}
      aria-expanded={!closed}
      title={label}
      className={cn(
        "hidden size-11 shrink-0 items-center justify-center rounded-md text-light-on-surface-variant hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none lg:inline-flex",
        closed && "mb-gutter-sm self-center",
      )}
    >
      <Icon name={closed ? "chevron_right" : "chevron_left"} className="text-title-lg" />
    </button>
  );
}

function SidebarLink({ item, closed, className }: { item: NavItem; closed: boolean; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <NavLink
          item={item}
          aria-label={item.label}
          classFor={(active) =>
            cn(
              "flex min-h-11 shrink-0 items-center justify-center gap-gutter-md rounded-md py-gutter-sm transition-colors duration-state-change ease-state-change",
              !closed && "lg:justify-start lg:px-gutter-md",
              active
                ? "bg-light-primary-container text-light-on-primary-container"
                : "text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface",
              className,
            )
          }
        >
          {(active) => (
            <>
              <Icon name={item.icon} filled={active} className={cn("text-title-lg", active && "text-light-primary")} />
              <span className={cn("hidden font-label text-label-lg", !closed && "lg:inline")}>{item.label}</span>
            </>
          )}
        </NavLink>
      </TooltipTrigger>
      <TooltipContent side="right" className={cn(!closed && "lg:hidden")}>
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
}
