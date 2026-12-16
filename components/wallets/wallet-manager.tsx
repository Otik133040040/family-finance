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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/ui/icon";
import { archiveWallet, deleteWallet, restoreWallet } from "@/lib/actions/wallets";
import type { ActionResult } from "@/lib/errors";
import { totalActiveBalance, type WalletWithBalance } from "@/lib/wallets";
import { WalletCard } from "./wallet-card";
import { WalletForm } from "./wallet-form";

type FormState = { wallet?: WalletWithBalance } | null;

export function WalletManager({ wallets, canManage }: { wallets: WalletWithBalance[]; canManage: boolean }) {
  const [form, setForm] = useState<FormState>(null);
  const [toDelete, setToDelete] = useState<WalletWithBalance | null>(null);
  const [pending, startTransition] = useTransition();

  const active = wallets.filter((w) => !w.isArchived);
  const archived = wallets.filter((w) => w.isArchived);

  const run = (action: () => Promise<ActionResult>, success: string) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) toast.success(success);
      else toast.error(result.error);
    });

  const menu = (wallet: WalletWithBalance) =>
    canManage ? (
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={pending}
          aria-label={`Kelola dompet ${wallet.name}`}
          className="-mr-gutter-xs flex size-11 shrink-0 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none disabled:opacity-50"
        >
          <Icon name="more_vert" className="text-title-lg" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          {wallet.isArchived ? (
            <DropdownMenuItem onSelect={() => run(() => restoreWallet(wallet.id), "Dompet dipulihkan")}>
              <Icon name="unarchive" className="text-title-md" /> Pulihkan
            </DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => setForm({ wallet })}>
                <Icon name="edit" className="text-title-md" /> Ubah
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => run(() => archiveWallet(wallet.id), "Dompet diarsipkan")}>
                <Icon name="archive" className="text-title-md" /> Arsipkan
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem variant="destructive" onSelect={() => setToDelete(wallet)}>
            <Icon name="delete" className="text-title-md" /> Hapus
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  const grid = "grid grid-cols-1 gap-gutter-md min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <>
      <section
        aria-label="Total saldo"
        className="flex flex-wrap items-center justify-between gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-card"
      >
        <div>
          <p className="font-label text-label-md text-light-on-surface-variant">Total saldo dompet aktif</p>
          <p className="font-headline text-headline-lg text-light-on-surface">
            <Money value={totalActiveBalance(wallets)} negativeRed />
          </p>
        </div>
        {canManage ? (
          <button
            type="button"
            onClick={() => setForm({})}
            className="inline-flex h-11 items-center gap-gutter-xs rounded-md bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary shadow-sm hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <Icon name="add" className="text-title-md" /> Tambah dompet
          </button>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Dompet dikelola oleh pemilik keluarga.
          </p>
        )}
      </section>

      <section aria-label="Dompet aktif" className={grid}>
        {active.map((wallet) => (
          <WalletCard key={wallet.id} wallet={wallet} actions={menu(wallet)} />
        ))}
      </section>

      {archived.length > 0 && (
        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-title-md text-light-on-surface">Diarsipkan</h2>
          <div className={grid}>
            {archived.map((wallet) => (
              <WalletCard key={wallet.id} wallet={wallet} actions={menu(wallet)} className="opacity-70" />
            ))}
          </div>
        </section>
      )}

      <Dialog open={form !== null} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto p-gutter-xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-headline text-title-lg">
              {form?.wallet ? "Ubah dompet" : "Tambah dompet"}
            </DialogTitle>
            <DialogDescription>Saldo dihitung otomatis dari saldo awal dan transaksi.</DialogDescription>
          </DialogHeader>
          {form !== null && (
            <WalletForm
              key={form.wallet?.id ?? "baru"}
              wallet={form.wallet}
              onDone={() => {
                setForm(null);
                toast.success("Dompet tersimpan");
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus dompet {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Hanya dompet tanpa transaksi yang bisa dihapus. Jika sudah dipakai, arsipkan saja.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => toDelete && run(() => deleteWallet(toDelete.id), "Dompet dihapus")}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
