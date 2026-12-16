"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";

import { Icon } from "@/components/ui/icon";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { TransactionFormData } from "@/lib/queries/transaction-form";
import { TransactionDetailView, type Detail } from "./transaction-detail";

const DESKTOP = "(min-width: 1024px)";
const subscribe = (callback: () => void) => {
  const media = window.matchMedia(DESKTOP);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};

/** Detail dari ?id=: panel kanan di desktop, bottom sheet di HP & tablet. */
export function DetailPanel({ detail, formData }: { detail: Detail | null; formData: TransactionFormData | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(DESKTOP).matches,
    () => true,
  );

  const closeHref = () => {
    const params = new URLSearchParams(searchParams);
    params.delete("id");
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };
  const close = () => router.replace(closeHref(), { scroll: false });
  const body = detail && (
    <TransactionDetailView key={detail.id} detail={detail} formData={formData} onDeleted={close} />
  );

  if (!isDesktop) {
    return (
      <Sheet open={detail !== null} onOpenChange={(open) => !open && close()}>
        <SheetContent side="bottom" className="max-h-[88dvh] overflow-y-auto rounded-t-xl pb-gutter-xl">
          <SheetHeader>
            <SheetTitle>Detail Transaksi</SheetTitle>
            <SheetDescription className="sr-only">Rincian transaksi terpilih.</SheetDescription>
          </SheetHeader>
          <div className="px-page-margin">{body}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      aria-label="Detail Transaksi"
      className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] flex-col gap-gutter-lg overflow-y-auto rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-card lg:flex"
    >
      <div className="flex min-h-11 items-center justify-between border-b border-light-outline-variant pb-gutter-sm">
        <h2 className="font-headline text-title-md text-light-on-surface">Detail Transaksi</h2>
        {detail && (
          <Link href={closeHref()} scroll={false} aria-label="Tutup detail" className="flex size-11 items-center justify-center">
            <Icon name="close" />
          </Link>
        )}
      </div>
      {body ?? (
        <p className="font-body text-body-md text-light-on-surface-variant">Pilih transaksi untuk melihat rinciannya.</p>
      )}
    </aside>
  );
}
