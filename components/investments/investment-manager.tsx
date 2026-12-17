"use client";

import Link from "next/link";
import { useState } from "react";

import { iconButtonClass } from "@/components/layout/icon-button";
import { Money } from "@/components/money/money";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { useRunAction } from "@/components/settings/use-run-action";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/ui/icon";
import { deleteHolding } from "@/lib/actions/investments";
import { ASSET_TYPE_META, formatQuantity, returnPercent } from "@/lib/calc/investments";
import { categoryTone } from "@/lib/categories";
import type { DateKey } from "@/lib/dates";
import { formatPercent, formatTanggal } from "@/lib/format";
import type { Holding } from "@/lib/queries/investments";
import { cn } from "@/lib/utils";
import { HoldingDialog, TradeDialog, ValueDialog, type Option } from "./investment-dialogs";

const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";
const secondary =
  "inline-flex h-11 items-center gap-gutter-xs rounded-md bg-brand-teal-soft px-gutter-lg font-label text-label-lg text-light-primary focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none disabled:opacity-50";

type DialogState =
  | { type: "holding"; holding: Holding | null }
  | { type: "buy" | "sell"; holding: Holding | null }
  | { type: "value"; holding: Holding };

export function InvestmentManager({
  holdings,
  investmentWallets,
  otherWallets,
  today,
  children,
}: {
  holdings: Holding[];
  investmentWallets: Option[];
  otherWallets: Option[];
  today: DateKey;
  /** Ringkasan & grafik dari server, tampil di antara tombol dan daftar aset. */
  children: React.ReactNode;
}) {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [deleting, setDeleting] = useState<Holding | null>(null);
  const { pending, run } = useRunAction();
  const close = () => setDialog(null);

  const owned = holdings.filter((h) => h.currentValue > 0 || h.costBasis > 0);
  const sold = holdings.filter((h) => !owned.includes(h));

  const row = (h: Holding) => {
    const meta = ASSET_TYPE_META[h.assetType];
    const percent = returnPercent(h.currentValue, h.costBasis);
    return (
      <li key={h.id} className="flex flex-col gap-gutter-sm py-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md", categoryTone(meta.color))}>
          <Icon name={meta.icon} className="text-title-md" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-headline text-title-sm text-light-on-surface">{h.name}</span>
          <span className="block font-body text-body-sm text-light-on-surface-variant">
            {meta.label}
            {h.quantity > 0 && ` · ${formatQuantity(h.quantity)} ${h.unitLabel}`}
          </span>
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={`Menu ${h.name}`} className={iconButtonClass} disabled={pending}>
            <Icon name="more_vert" className="text-title-lg" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48 bg-light-surface-container-lowest">
            <DropdownMenuItem className="min-h-11" onSelect={() => setDialog({ type: "value", holding: h })}>
              <Icon name="refresh" /> Perbarui nilai
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onSelect={() => setDialog({ type: "buy", holding: h })}>
              <Icon name="add" /> Beli
            </DropdownMenuItem>
            {owned.includes(h) && (
              <DropdownMenuItem className="min-h-11" onSelect={() => setDialog({ type: "sell", holding: h })}>
                <Icon name="payments" /> Jual
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="min-h-11" onSelect={() => setDialog({ type: "holding", holding: h })}>
              <Icon name="edit" /> Ubah
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-11 text-expense" onSelect={() => setDeleting(h)}>
              <Icon name="delete" /> Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
        {percent !== null && (
          // Nilai sekarang = angka yang terakhir diisi lewat "Perbarui nilai"; modal = total uang yang dipakai membeli.
          <dl className="grid grid-cols-3 gap-gutter-sm rounded-md bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-sm">
            <div>
              <dt className="text-light-on-surface-variant">Nilai sekarang</dt>
              <dd className="font-headline text-title-sm text-light-on-surface">
                <Money value={h.currentValue} />
              </dd>
            </div>
            <div>
              <dt className="text-light-on-surface-variant">Modal</dt>
              <dd className="font-headline text-title-sm text-light-on-surface">
                <Money value={h.costBasis} />
              </dd>
            </div>
            <div>
              <dt className="text-light-on-surface-variant">{h.currentValue >= h.costBasis ? "Untung" : "Rugi"}</dt>
              <dd className="font-headline text-title-sm">
                <Money value={Math.abs(h.currentValue - h.costBasis)} sign={h.currentValue >= h.costBasis ? "income" : "expense"} />
                <span className={cn("block font-label text-label-md", percent < 0 ? "text-expense" : "text-income")}>
                  {formatPercent(percent, { sign: true })}
                </span>
              </dd>
            </div>
          </dl>
        )}
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Nilai per {formatTanggal(h.valueUpdatedAt)} · {h.valueSource ?? "diisi manual"}
          {h.valueSource && (
            <span className="block">
              Perkiraan dari harga beli kembali, bukan harga resmi. Harga jual sebenarnya bisa berbeda di tiap toko.
            </span>
          )}
        </p>
      </li>
    );
  };

  if (!investmentWallets.length && !holdings.length) {
    return (
      <div className={cn(card, "flex flex-col items-center gap-gutter-sm p-gutter-xl text-center")}>
        <Icon name="trending_up" className="text-display-lg text-brand-teal" />
        <p className="font-headline text-title-md text-light-on-surface">Belum ada dompet investasi</p>
        <p className="max-w-sm font-body text-body-md text-light-on-surface-variant">
          Buat dompet bertipe Investasi (mis. RDN atau Emas). Dompet dibuat oleh pemilik keluarga.
        </p>
        <Link href="/dompet" className={secondary}>
          Buka Dompet
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap gap-gutter-sm">
        <button
          type="button"
          onClick={() => setDialog({ type: "buy", holding: null })}
          className="inline-flex h-11 items-center gap-gutter-xs rounded-md bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary shadow-sm"
        >
          <Icon name="add" className="text-title-md" /> Beli
        </button>
        <button type="button" disabled={!owned.length} onClick={() => setDialog({ type: "sell", holding: null })} className={secondary}>
          <Icon name="payments" className="text-title-md" /> Jual
        </button>
        <button type="button" onClick={() => setDialog({ type: "holding", holding: null })} className={secondary}>
          <Icon name="savings" className="text-title-md" /> Tambah aset
        </button>
      </div>

      {children}

      <section aria-labelledby="aset" className={cn(card, "p-gutter-md md:p-gutter-lg")}>
        <div className="flex items-center justify-between gap-gutter-md">
          <h2 id="aset" className="font-headline text-title-lg text-light-on-surface">
            Kepemilikan Aset
          </h2>
          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">{owned.length} produk</span>
        </div>
        {owned.length ? (
          <ul className="divide-y divide-light-outline-variant">{owned.map(row)}</ul>
        ) : (
          <p className="py-gutter-md font-body text-body-md text-light-on-surface-variant">
            Belum ada aset. Pakai Beli untuk pembelian baru, atau Tambah aset untuk yang sudah dimiliki.
          </p>
        )}
      </section>

      {sold.length > 0 && (
        <section aria-labelledby="habis" className={cn(card, "p-gutter-md md:p-gutter-lg")}>
          <h2 id="habis" className="font-headline text-title-md text-light-on-surface">
            Sudah dijual habis
          </h2>
          <ul className="divide-y divide-light-outline-variant">{sold.map(row)}</ul>
        </section>
      )}

      {dialog?.type === "holding" && (
        <HoldingDialog holding={dialog.holding} investmentWallets={investmentWallets} onClose={close} />
      )}
      {(dialog?.type === "buy" || dialog?.type === "sell") && (
        <TradeDialog
          kind={dialog.type}
          holding={dialog.holding}
          holdings={dialog.type === "sell" ? owned : holdings}
          investmentWallets={investmentWallets}
          otherWallets={otherWallets}
          today={today}
          onClose={close}
        />
      )}
      {dialog?.type === "value" && <ValueDialog holding={dialog.holding} today={today} onClose={close} />}
      <ConfirmDialog
        open={deleting !== null}
        title={`Hapus ${deleting?.name}?`}
        description="Catatan beli dan jualnya ikut terhapus, seolah tidak pernah dibeli: uangnya kembali dihitung sebagai kas. Transfer yang sudah tercatat tetap ada."
        confirmLabel="Hapus"
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) run(() => deleteHolding(deleting.id), "Aset dihapus");
          setDeleting(null);
        }}
      />
    </div>
  );
}
