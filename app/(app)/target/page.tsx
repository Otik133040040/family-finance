import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { GoalManager } from "@/components/goals/goal-manager";
import { HideAmountsButton } from "@/components/layout/hide-amounts-button";
import { Skeleton } from "@/components/ui/skeleton";
import { getGoals } from "@/lib/queries/goals";
import { getTransactionFormData } from "@/lib/queries/transaction-form";
import { getWallets } from "@/lib/queries/wallets";

export const metadata: Metadata = { title: "Target Tabungan" };

export default function GoalsPage() {
  return (
    <>
      <header className="flex items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Target Tabungan</h1>
        <div className="md:hidden">
          <HideAmountsButton />
        </div>
      </header>
      <Suspense fallback={<Skeleton className="h-64 rounded-lg" />}>
        <Goals />
      </Suspense>
    </>
  );
}

async function Goals() {
  await connection();
  const [goals, wallets, form] = await Promise.all([getGoals(), getWallets(), getTransactionFormData()]);
  const active = wallets.filter((w) => !w.isArchived);

  return (
    <GoalManager
      goals={goals}
      // Dompet tujuan: tabungan atau investasi.
      targetWallets={active.filter((w) => w.type === "savings" || w.type === "investment").map(({ id, name }) => ({ id, name }))}
      wallets={active.map(({ id, name }) => ({ id, name }))}
      members={form.members}
      memberId={form.memberId}
      today={form.today}
    />
  );
}
