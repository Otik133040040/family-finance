"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { isActive, withMonth, type NavItem } from "./nav-items";

/** Link menu yang tahu dirinya aktif dan membawa ?bulan= ke halaman berbasis bulan. */
export function NavLink({
  item,
  classFor,
  children,
  ...rest
}: {
  item: NavItem;
  /** Bukan `className`: TooltipTrigger asChild akan menggabungkan className menjadi string. */
  classFor: (active: boolean) => string;
  children: (active: boolean) => ReactNode;
  "aria-label"?: string;
}) {
  const pathname = usePathname();
  const month = useSearchParams().get("bulan");
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={withMonth(item, month)}
      aria-current={active ? "page" : undefined}
      {...rest}
      className={classFor(active)}
    >
      {children(active)}
    </Link>
  );
}
