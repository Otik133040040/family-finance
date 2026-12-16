"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Money } from "@/components/money/money";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteTransaction } from "@/lib/actions/transactions";
import { formatJam, formatTanggal } from "@/lib/format";
import type { TransactionFormData } from "@/lib/queries/transaction-form";
import type { TransactionDetail } from "@/lib/queries/transactions";
import { titleOf } from "@/lib/transactions";
import { TransactionForm } from "./transaction-form";

export type Detail = NonNullable<TransactionDetail>;

/** Isi "Detail Transaksi"; tombol Ubah & Hapus hanya untuk pembuat atau pemilik. */
export function TransactionDetailView({
  detail,
  formData,
  onDeleted,
}: {
  detail: Detail;
  formData: TransactionFormData | null;
  onDeleted: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = () =>
    startTransition(async () => {
      const result = await deleteTransaction(detail.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Transaksi dihapus");
      onDeleted();
    });

  const rows: [string, string][] = [
    ["Kategori", detail.categoryName ?? "Transfer"],
    [
      "Dompet",
      detail.type === "transfer" ? `${detail.walletName} → ${detail.toWalletName}` : detail.walletName,
    ],
    ["Anggota", detail.memberName ?? "—"],
    ["Dicatat oleh", detail.createdByName ?? "—"],
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div>
        <p className="font-headline text-title-lg break-words text-light-on-surface">{titleOf(detail)}</p>
        <p className="mt-gutter-xs">
          <Money value={detail.amount} sign={detail.type} className="font-headline text-headline-lg" />
        </p>
        <p className="mt-gutter-xs font-body text-body-sm text-light-on-surface-variant tabular-nums">
          {formatTanggal(detail.occurredAt)} · {formatJam(detail.occurredAt)}
        </p>
      </div>

      <dl className="flex flex-col gap-gutter-sm rounded-md bg-light-surface-container-low p-gutter-md">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-gutter-md">
            <dt className="font-body text-body-sm text-light-on-surface-variant">{label}</dt>
            <dd className="text-right font-headline text-title-sm text-light-on-surface">{value}</dd>
          </div>
        ))}
      </dl>

      <div>
        <p className="mb-gutter-xs font-label text-label-sm text-light-on-surface-variant">Catatan</p>
        <p className="font-body text-body-md break-words text-light-on-surface">{detail.note ?? "—"}</p>
      </div>

      {detail.receiptUrl && (
        <a href={detail.receiptUrl} target="_blank" rel="noreferrer" className="block">
          {/* Signed URL sementara: tidak lewat optimasi gambar Next. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={detail.receiptUrl}
            alt="Foto struk"
            className="max-h-64 w-full rounded-md border border-light-outline-variant object-contain"
          />
        </a>
      )}

      {detail.canEdit && (
        <div className="grid grid-cols-2 gap-gutter-sm border-t border-light-outline-variant pt-gutter-md">
          <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={!formData || pending}
            className="h-11 rounded-md bg-light-primary-container font-label text-label-md text-light-on-primary-container disabled:opacity-60"
          >
            Ubah
          </button>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={pending}
            className="h-11 rounded-md bg-expense-container font-label text-label-md text-on-expense-container disabled:opacity-60"
          >
            {pending ? "Menghapus…" : "Hapus"}
          </button>
        </div>
      )}

      {formData && (
        <Dialog open={editing} onOpenChange={setEditing}>
          <DialogContent className="max-h-[92dvh] overflow-y-auto bg-light-surface-container-lowest p-page-margin sm:max-w-2xl md:p-gutter-xl">
            <DialogHeader>
              <DialogTitle className="font-headline text-headline-md">Ubah Transaksi</DialogTitle>
              <DialogDescription className="sr-only">Ubah data transaksi.</DialogDescription>
            </DialogHeader>
            <TransactionForm data={formData} initial={detail.values} onDone={() => setEditing(false)} />
          </DialogContent>
        </Dialog>
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus transaksi ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Saldo dompet ikut berubah dan foto struk dihapus. Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
