import type { ReactNode } from "react";

import { Icon } from "@/components/ui/icon";

export function BrandLogo() {
  return (
    <div className="flex items-center gap-gutter-sm">
      <span className="flex size-10 items-center justify-center rounded-md bg-brand-teal text-white">
        <Icon name="account_balance_wallet" filled className="text-[24px]" />
      </span>
      <span className="font-headline text-title-lg text-light-on-surface">Dompet Keluarga</span>
    </div>
  );
}

export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex w-full max-w-md flex-col gap-gutter-lg">
      <div className="flex justify-center">
        <BrandLogo />
      </div>
      <section className="flex flex-col gap-gutter-lg rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-card md:p-gutter-xl">
        <header className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-md text-light-on-surface">{title}</h1>
          {description && (
            <p className="font-body text-body-md text-light-on-surface-variant">{description}</p>
          )}
        </header>
        {children}
      </section>
      {footer && (
        <p className="text-center font-body text-body-md text-light-on-surface-variant">{footer}</p>
      )}
    </div>
  );
}
