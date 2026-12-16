import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { BudgetSkeleton, BudgetView } from "@/components/budgets/budget-view";
import { HideAmountsButton } from "@/components/layout/hide-amounts-button";
import { MonthPicker } from "@/components/layout/month-picker";
import { currentMonthKey, parseMonthParam } from "@/lib/dates";

export const metadata: Metadata = { title: "Anggaran" };

export default async function BudgetPage({
  searchParams,
}: PageProps<"/anggaran">) {
  await connection();
  const month = parseMonthParam((await searchParams).bulan, { maxOffset: 1 });

  return (
    <>
      <header className="flex items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          Anggaran<span className="hidden md:inline"> &amp; Alokasi Gaji</span>
        </h1>
        <div className="md:hidden">
          <HideAmountsButton />
        </div>
      </header>
      <MonthPicker
        currentMonth={currentMonthKey()}
        className="self-start lg:hidden"
      />
      <Suspense key={month} fallback={<BudgetSkeleton />}>
        <BudgetView month={month} />
      </Suspense>
    </>
  );
}
