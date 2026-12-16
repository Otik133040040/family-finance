import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { HideAmountsButton } from "@/components/layout/hide-amounts-button";
import { PeriodBar } from "@/components/reports/period-bar";
import { ReportView } from "@/components/reports/report-view";
import { Skeleton } from "@/components/ui/skeleton";
import { parsePeriod } from "@/lib/calc/report";

export const metadata: Metadata = { title: "Laporan" };

export default async function ReportPage({ searchParams }: PageProps<"/laporan">) {
  await connection();
  const period = parsePeriod(await searchParams);

  return (
    <>
      <header className="flex items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Laporan</h1>
        <div className="md:hidden">
          <HideAmountsButton />
        </div>
      </header>
      <PeriodBar period={period} />
      <Suspense key={`${period.kind}-${period.key}`} fallback={<Skeleton className="h-96 rounded-lg" />}>
        <ReportView period={period} />
      </Suspense>
    </>
  );
}
