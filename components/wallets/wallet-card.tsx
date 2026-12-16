import type { ReactNode } from "react";

import { Money } from "@/components/money/money";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { WALLET_TYPE_META, type WalletWithBalance } from "@/lib/wallets";

/** Kartu dompet seperti di desain Beranda: ikon + label tipe, lalu nama dan saldo. */
export function WalletCard({
  wallet,
  actions,
  className,
}: {
  wallet: WalletWithBalance;
  actions?: ReactNode;
  className?: string;
}) {
  const meta = WALLET_TYPE_META[wallet.type];
  return (
    <article
      className={cn(
        "flex flex-col gap-gutter-sm rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-card",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", meta.tone)}>
          <Icon name={meta.icon} className="text-title-md" />
        </span>
        {/* Tombol menu di pojok, supaya teks di bawahnya memakai lebar kartu penuh. */}
        <div className="flex items-center gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">{meta.label}</span>
          {actions && <div className="-my-1 -mr-2">{actions}</div>}
        </div>
      </div>
      <div className="min-w-0">
        <h3 className="truncate font-headline text-title-sm text-light-on-surface">{wallet.name}</h3>
        <p className="font-headline text-title-md text-light-on-surface tabular-nums">
          <Money value={wallet.balance} negativeRed />
        </p>
      </div>
      {wallet.investment && (
        <dl className="mt-auto flex flex-col gap-gutter-xs border-t border-light-outline-variant pt-gutter-sm font-body text-body-sm">
          {[
            { label: "Nilai investasi", value: wallet.investment.value },
            { label: "Kas belum diinvestasikan", value: wallet.investment.cash },
          ].map((row) => (
            <div key={row.label} className="flex flex-wrap items-baseline justify-between gap-x-gutter-sm">
              <dt className="text-light-on-surface-variant">{row.label}</dt>
              <dd className="ml-auto font-label text-light-on-surface tabular-nums">
                <Money value={row.value} negativeRed />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}
