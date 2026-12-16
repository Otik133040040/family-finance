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
        <span className={cn("flex size-9 items-center justify-center rounded-md", meta.tone)}>
          <Icon name={meta.icon} className="text-title-md" />
        </span>
        <span className="font-label text-label-sm text-light-on-surface-variant">{meta.label}</span>
      </div>
      <div className="flex items-end justify-between gap-gutter-sm">
        <div className="min-w-0">
          <h3 className="truncate font-headline text-title-sm text-light-on-surface">{wallet.name}</h3>
          <p className="font-body text-body-md text-light-on-surface-variant">
            <Money value={wallet.balance} negativeRed />
          </p>
          {wallet.investment && (
            <dl className="font-body text-body-sm text-light-on-surface-variant">
              <div className="flex flex-wrap gap-x-gutter-xs">
                <dt>Nilai investasi</dt>
                <dd>
                  <Money value={wallet.investment.value} />
                </dd>
              </div>
              <div className="flex flex-wrap gap-x-gutter-xs">
                <dt>Kas belum diinvestasikan</dt>
                <dd>
                  <Money value={wallet.investment.cash} negativeRed />
                </dd>
              </div>
            </dl>
          )}
        </div>
        {actions}
      </div>
    </article>
  );
}
