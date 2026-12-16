import Link from "next/link";

import { cn } from "@/lib/utils";
import type { WalletWithBalance } from "@/lib/wallets";
import { WalletCard } from "./wallet-card";

/** Kartu dompet aktif di Beranda: geser horizontal di HP, grid di tablet/desktop. */
export function WalletStrip({ wallets }: { wallets: WalletWithBalance[] }) {
  return (
    <section aria-label="Dompet keluarga">
      <div className="mb-gutter-sm flex items-center justify-between">
        <h2 className="font-headline text-title-md text-light-on-surface">Dompet</h2>
        <Link href="/dompet" className="inline-flex min-h-11 min-w-11 items-center justify-end font-label text-label-md text-light-primary">
          Lihat semua
        </Link>
      </div>
      <div className="-mx-page-margin flex gap-gutter-md overflow-x-auto px-page-margin pb-gutter-xs md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 xl:grid-cols-4">
        {wallets
          .filter((w) => !w.isArchived)
          .map((wallet) => (
            <WalletCard
              key={wallet.id}
              wallet={wallet}
              // HP: lebar tetap supaya angka besar tidak terjepit; kartu investasi butuh lebih lebar.
              className={cn("shrink-0 md:w-auto", wallet.investment ? "w-64" : "w-44")}
            />
          ))}
      </div>
    </section>
  );
}
