import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { DebtManager } from "@/components/debts/debt-manager";
import { HideAmountsButton } from "@/components/layout/hide-amounts-button";
import { Skeleton } from "@/components/ui/skeleton";
import { getDebts } from "@/lib/queries/debts";
import { getTransactionFormData } from "@/lib/queries/transaction-form";

export const metadata: Metadata = { title: "Utang & Piutang" };

export default function DebtsPage() {
  return (
    <>
      <header className="flex items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Utang &amp; Piutang</h1>
        <div className="md:hidden">
          <HideAmountsButton />
        </div>
      </header>
      <Suspense fallback={<Skeleton className="h-64 rounded-lg" />}>
        <Debts />
      </Suspense>
    </>
  );
}

async function Debts() {
  await connection();
  const [debts, data] = await Promise.all([getDebts(), getTransactionFormData()]);
  return <DebtManager debts={debts} data={data} />;
}
