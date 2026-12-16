"use client";

import { useRouter } from "next/navigation";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { TransactionFormData } from "@/lib/queries/transaction-form";
import { TransactionForm } from "./transaction-form";

/** Dibuka lewat intercepting route: layar penuh di HP, modal di tablet & desktop. Tutup = kembali. */
export function TransactionDialog({ data }: { data: TransactionFormData }) {
  const router = useRouter();
  const close = () => router.back();
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="top-0 left-0 flex h-dvh max-h-dvh max-w-full translate-x-0 translate-y-0 flex-col gap-gutter-md overflow-y-auto rounded-none bg-light-surface-container-lowest p-page-margin sm:max-w-full md:top-1/2 md:left-1/2 md:h-auto md:max-h-[92dvh] md:max-w-2xl md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl md:p-gutter-xl">
        <DialogHeader>
          <DialogTitle className="font-headline text-headline-md">Tambah Transaksi</DialogTitle>
          <DialogDescription className="sr-only">Catat pengeluaran, pemasukan, atau transfer.</DialogDescription>
        </DialogHeader>
        <TransactionForm data={data} onDone={close} />
      </DialogContent>
    </Dialog>
  );
}
