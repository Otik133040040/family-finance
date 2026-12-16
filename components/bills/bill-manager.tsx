"use client";

import { useState } from "react";

import { useRunAction } from "@/components/settings/use-run-action";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/ui/icon";
import { iconButtonClass } from "@/components/layout/icon-button";
import { deleteBill, setBillActive } from "@/lib/actions/bills";
import { RECURRENCE_LABELS } from "@/lib/actions/schemas/bill";
import type { Bill } from "@/lib/queries/bills";
import type { TransactionFormData } from "@/lib/queries/transaction-form";
import { cn } from "@/lib/utils";
import { BillFormDialog, PayBillDialog } from "./bill-dialogs";
import { BillSummary } from "./bill-row";

const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";

export function BillManager({ bills, data }: { bills: Bill[]; data: TransactionFormData }) {
  // undefined = tertutup, null = tagihan baru.
  const [editing, setEditing] = useState<Bill | null | undefined>(undefined);
  const [paying, setPaying] = useState<Bill | null>(null);
  const [deleting, setDeleting] = useState<Bill | null>(null);
  const { pending, run } = useRunAction();

  const active = bills.filter((b) => b.isActive);
  const inactive = bills.filter((b) => !b.isActive);

  const menu = (bill: Bill) => (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Menu ${bill.name}`} className={iconButtonClass} disabled={pending}>
        <Icon name="more_vert" className="text-title-lg" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-light-surface-container-lowest">
        <DropdownMenuItem className="min-h-11" onSelect={() => setEditing(bill)}>
          <Icon name="edit" /> Ubah
        </DropdownMenuItem>
        <DropdownMenuItem
          className="min-h-11"
          onSelect={() =>
            run(() => setBillActive(bill.id, !bill.isActive), bill.isActive ? "Tagihan dinonaktifkan" : "Tagihan diaktifkan")
          }
        >
          <Icon name={bill.isActive ? "archive" : "unarchive"} /> {bill.isActive ? "Nonaktifkan" : "Aktifkan"}
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-11 text-expense" onSelect={() => setDeleting(bill)}>
          <Icon name="delete" /> Hapus
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="flex max-w-3xl flex-col gap-gutter-lg">
      <button
        type="button"
        onClick={() => setEditing(null)}
        className="inline-flex h-11 items-center gap-gutter-xs self-start rounded-md bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary shadow-sm"
      >
        <Icon name="add" className="text-title-md" /> Tambah tagihan
      </button>

      {active.length === 0 ? (
        <div className={cn(card, "flex flex-col items-center gap-gutter-sm p-gutter-xl text-center")}>
          <Icon name="event_repeat" className="text-display-lg text-brand-teal" />
          <p className="font-headline text-title-md text-light-on-surface">Belum ada tagihan aktif</p>
          <p className="max-w-sm font-body text-body-md text-light-on-surface-variant">
            Catat listrik, internet, atau SPP supaya tidak terlewat.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-gutter-sm">
          {active.map((bill) => (
            <li key={bill.id} className={cn(card, "flex flex-col gap-gutter-sm p-gutter-md")}>
              <div className="flex items-center gap-gutter-sm">
                <BillSummary bill={bill} />
                {menu(bill)}
              </div>
              <div className="flex items-center justify-between gap-gutter-md">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {RECURRENCE_LABELS[bill.recurrence]}
                </span>
                <button
                  type="button"
                  onClick={() => setPaying(bill)}
                  aria-label={`Bayar ${bill.name}`}
                  className="inline-flex h-11 items-center rounded-md bg-brand-teal-soft px-gutter-lg font-label text-label-lg text-light-primary focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none"
                >
                  Bayar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {inactive.length > 0 && (
        <section aria-labelledby="nonaktif" className="flex flex-col gap-gutter-sm">
          <h2 id="nonaktif" className="font-headline text-title-md text-light-on-surface">
            Nonaktif &amp; selesai
          </h2>
          <ul className={cn(card, "divide-y divide-light-outline-variant px-gutter-md")}>
            {inactive.map((bill) => (
              <li key={bill.id} className="flex items-center gap-gutter-sm py-gutter-sm">
                <BillSummary bill={{ ...bill, status: "later" }} />
                {menu(bill)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {editing !== undefined && <BillFormDialog bill={editing} data={data} onClose={() => setEditing(undefined)} />}
      {paying && <PayBillDialog bill={paying} data={data} onClose={() => setPaying(null)} />}
      <ConfirmDialog
        open={deleting !== null}
        title={`Hapus ${deleting?.name}?`}
        description="Transaksi pembayaran yang sudah tercatat tidak ikut terhapus."
        confirmLabel="Hapus"
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) run(() => deleteBill(deleting.id), "Tagihan dihapus");
          setDeleting(null);
        }}
      />
    </div>
  );
}
