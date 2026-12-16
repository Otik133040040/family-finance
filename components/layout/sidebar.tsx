"use client";

import { Icon } from "@/components/ui/icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { NavLink } from "./nav-link";
import { MAIN_NAV, SETTINGS_NAV, type NavItem } from "./nav-items";

/** Tablet (md): rail ikon 80px dengan tooltip. Desktop (lg): sidebar penuh 256px. */
export function Sidebar({ familyName }: { familyName: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col overflow-y-auto border-r border-light-outline-variant bg-light-surface-container-lowest md:flex lg:w-64">
      <div className="flex items-center justify-center gap-gutter-md px-gutter-lg py-gutter-xl lg:justify-start">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand-teal text-light-on-primary">
          <Icon name="account_balance_wallet" className="text-headline-md" />
        </span>
        <div className="hidden min-w-0 lg:block">
          <p className="font-headline text-title-md text-light-on-surface">Dompet Keluarga</p>
          <p className="truncate font-body text-body-sm text-light-on-surface-variant">{familyName}</p>
        </div>
      </div>

      <nav aria-label="Menu utama" className="flex flex-1 flex-col gap-gutter-xs px-gutter-md pb-gutter-xl">
        {MAIN_NAV.map((item) => (
          <SidebarLink key={item.href} item={item} />
        ))}
        <SidebarLink item={SETTINGS_NAV} className="mt-auto" />
      </nav>
    </aside>
  );
}

function SidebarLink({ item, className }: { item: NavItem; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <NavLink
          item={item}
          aria-label={item.label}
          classFor={(active) =>
            cn(
              "flex min-h-11 items-center justify-center gap-gutter-md rounded-md px-gutter-md py-gutter-sm transition-colors duration-state-change ease-state-change lg:justify-start",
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
              <span className="hidden font-label text-label-lg lg:inline">{item.label}</span>
            </>
          )}
        </NavLink>
      </TooltipTrigger>
      <TooltipContent side="right" className="lg:hidden">
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
}
