import type { ReactNode } from "react";

import { Icon } from "@/components/ui/icon";

export const errorActionClass =
  "inline-flex h-11 items-center justify-center gap-gutter-xs rounded-md px-gutter-xl font-label text-label-lg focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none";

/** Tampilan halaman gagal dimuat / tidak ditemukan. */
export function ErrorState({
  icon,
  title,
  message,
  children,
}: {
  icon: string;
  title: string;
  message: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-gutter-md px-page-margin py-section text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-brand-teal-soft text-light-primary">
        <Icon name={icon} className="text-display-lg" />
      </span>
      <h1 className="font-headline text-headline-md text-light-on-surface">{title}</h1>
      <p className="max-w-sm font-body text-body-md text-light-on-surface-variant">{message}</p>
      <div className="flex flex-wrap justify-center gap-gutter-sm">{children}</div>
    </div>
  );
}
