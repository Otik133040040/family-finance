import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { HideAmountsButton } from "@/components/layout/hide-amounts-button";
import { Skeleton } from "@/components/ui/skeleton";
import { ZakatView } from "@/components/zakat/zakat-view";
import { getTransactionFormData } from "@/lib/queries/transaction-form";
import { getZakatPage } from "@/lib/queries/zakat";

export const metadata: Metadata = { title: "Zakat & Sedekah" };

export default function ZakatPage() {
  return (
    <>
      <header className="flex items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Zakat &amp; Sedekah</h1>
        <div className="md:hidden">
          <HideAmountsButton />
        </div>
      </header>
      <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
        <Zakat />
      </Suspense>
    </>
  );
}

async function Zakat() {
  await connection();
  const [page, form] = await Promise.all([getZakatPage(), getTransactionFormData()]);
  return <ZakatView page={page} form={form} />;
}
