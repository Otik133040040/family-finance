"use client";

import { useState } from "react";

import { iconButtonClass } from "@/components/layout/icon-button";
import { Money } from "@/components/money/money";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { useRunAction } from "@/components/settings/use-run-action";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/ui/icon";
import { deleteDebt } from "@/lib/actions/debts";
import type { DebtDirection } from "@/lib/calc/debts";
import type { Debt } from "@/lib/queries/debts";
import type { TransactionFormData } from "@/lib/queries/transaction-form";
import { cn } from "@/lib/utils";
import { dateLabel, DebtFormDialog, PayDebtDialog, PaymentHistoryDialog } from "./debt-dialogs";

const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";
const TABS: { id: DebtDirection; label: string }[] = [
  { id: "utang", label: "Utang" },
  { id: "piutang", label: "Piutang" },
];

export function DebtManager({ debts, data }: { debts: Debt[]; data: TransactionFormData }) {
  const [tab, setTab] = useState<DebtDirection>("utang");
  // undefined = tertutup, null = catatan baru.
  const [editing, setEditing] = useState<Debt | null | undefined>(undefined);
  const [paying, setPaying] = useState<string | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Debt | null>(null);
  const { pending, run } = useRunAction();

  const list = debts.filter((d) => d.direction === tab);
  const open = list.filter((d) => d.status !== "paid");
  const paid = list.filter((d) => d.status === "paid");
  const remaining = (direction: DebtDirection) =>
    debts.filter((d) => d.direction === direction).reduce((sum, d) => sum + d.remaining, 0);
  // Dicari ulang dari `debts` supaya dialog ikut data terbaru.
  const payingDebt = debts.find((d) => d.id === paying);
  const historyDebt = debts.find((d) => d.id === history);
  const noun = tab === "utang" ? "utang" : "piutang";

  const item = (debt: Debt) => (
    <li key={debt.id} className={cn(card, "flex min-w-0 flex-col gap-gutter-sm p-gutter-md")}>
      <div className="flex items-center gap-gutter-sm">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-headline text-title-md text-light-on-surface">{debt.party}</span>
          <span className={cn("block font-body text-body-sm", debt.status === "overdue" ? "text-expense" : "text-light-on-surface-variant")}>
            {debt.status === "paid"
              ? "Lunas"
              : debt.dueDate
                ? `${debt.status === "overdue" ? "Terlambat · " : ""}Jatuh tempo ${dateLabel(debt.dueDate)}`
                : `Sejak ${dateLabel(debt.date)}`}
          </span>
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label={`Menu ${debt.party}`} className={iconButtonClass} disabled={pending}>
            <Icon name="more_vert" className="text-title-lg" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-light-surface-container-lowest">
            <DropdownMenuItem className="min-h-11" onSelect={() => setHistory(debt.id)}>
              <Icon name="receipt_long" /> Riwayat pembayaran
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" onSelect={() => setEditing(debt)}>
              <Icon name="edit" /> Ubah
            </DropdownMenuItem>
            <DropdownMenuItem className="min-h-11 text-expense" onSelect={() => setDeleting(debt)}>
              <Icon name="delete" /> Hapus
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {debt.note && <p className="font-body text-body-sm break-words text-light-on-surface-variant">{debt.note}</p>}
      <p className="font-body text-body-md text-light-on-surface-variant">
        Sisa <Money value={debt.remaining} className="font-headline text-title-md text-light-on-surface" /> dari{" "}
        <Money value={debt.principal} />
      </p>
      <div
        role="progressbar"
        aria-label={`Terbayar ${debt.party}`}
        aria-valuenow={debt.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-full bg-light-surface-container"
      >
        <div className="h-full rounded-full bg-brand-teal" style={{ width: `${debt.percent}%` }} />
      </div>
      {debt.status !== "paid" && (
        <button
          type="button"
          onClick={() => setPaying(debt.id)}
          aria-label={`${tab === "utang" ? "Bayar" : "Terima dari"} ${debt.party}`}
          className="inline-flex h-11 items-center justify-center rounded-md bg-brand-teal-soft font-label text-label-lg text-light-primary focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none"
        >
          {tab === "utang" ? "Bayar cicilan" : "Terima pembayaran"}
        </button>
      )}
    </li>
  );

  const grid = "grid grid-cols-1 gap-gutter-md md:grid-cols-2 xl:grid-cols-3";

  return (
    <div className="flex flex-col gap-gutter-lg">
      <section aria-label="Ringkasan" className="grid grid-cols-2 gap-gutter-md">
        <article className={cn(card, "p-gutter-md lg:p-gutter-lg")}>
          <p className="font-label text-label-md text-light-on-surface-variant">Sisa utang</p>
          <Money value={remaining("utang")} className="font-headline text-title-lg text-expense" />
        </article>
        <article className={cn(card, "p-gutter-md lg:p-gutter-lg")}>
          <p className="font-label text-label-md text-light-on-surface-variant">Sisa piutang</p>
          <Money value={remaining("piutang")} className="font-headline text-title-lg text-income" />
        </article>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div role="group" aria-label="Jenis catatan" className="flex rounded-md bg-light-surface-container-low">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "h-11 rounded-md px-gutter-lg font-label text-label-lg",
                tab === t.id ? "bg-light-primary text-light-on-primary" : "text-light-on-surface-variant",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setEditing(null)}
          className="inline-flex h-11 items-center gap-gutter-xs rounded-md bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary shadow-sm"
        >
          <Icon name="add" className="text-title-md" /> Tambah {noun}
        </button>
      </div>

      {open.length === 0 ? (
        <div className={cn(card, "flex flex-col items-center gap-gutter-sm p-gutter-xl text-center")}>
          <Icon name="swap_horizontal_circle" className="text-display-lg text-brand-teal" />
          <p className="font-headline text-title-md text-light-on-surface">Tidak ada {noun} berjalan</p>
        </div>
      ) : (
        <ul className={grid}>{open.map(item)}</ul>
      )}

      {paid.length > 0 && (
        <section aria-labelledby="lunas" className="flex flex-col gap-gutter-sm">
          <h2 id="lunas" className="font-headline text-title-md text-light-on-surface">
            Lunas
          </h2>
          <ul className={grid}>{paid.map(item)}</ul>
        </section>
      )}

      {editing !== undefined && (
        <DebtFormDialog debt={editing} direction={editing?.direction ?? tab} data={data} onClose={() => setEditing(undefined)} />
      )}
      {payingDebt && <PayDebtDialog debt={payingDebt} data={data} onClose={() => setPaying(null)} />}
      {historyDebt && <PaymentHistoryDialog debt={historyDebt} onClose={() => setHistory(null)} />}
      <ConfirmDialog
        open={deleting !== null}
        title={`Hapus catatan ${deleting?.party}?`}
        description="Perubahan saldo dompet dari pinjaman ini dibatalkan. Cicilan yang tercatat sebagai pengeluaran tetap ada di Transaksi."
        confirmLabel="Hapus"
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) run(() => deleteDebt(deleting.id), "Catatan dihapus");
          setDeleting(null);
        }}
      />
    </div>
  );
}
