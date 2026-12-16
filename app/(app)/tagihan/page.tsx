import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { BillManager } from "@/components/bills/bill-manager";
import { HideAmountsButton } from "@/components/layout/hide-amounts-button";
import { Skeleton } from "@/components/ui/skeleton";
import { getBills } from "@/lib/queries/bills";
import { getTransactionFormData } from "@/lib/queries/transaction-form";

export const metadata: Metadata = { title: "Tagihan" };

export default function BillsPage() {
  return (
    <>
      <header className="flex items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Tagihan</h1>
        <div className="md:hidden">
          <HideAmountsButton />
        </div>
      </header>
      <Suspense fallback={<Skeleton className="h-64 max-w-3xl rounded-lg" />}>
        <Bills />
      </Suspense>
    </>
  );
}

async function Bills() {
  await connection();
  const [bills, data] = await Promise.all([getBills(), getTransactionFormData()]);
  return <BillManager bills={bills} data={data} />;
}
