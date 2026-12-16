import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { InvestmentManager } from "@/components/investments/investment-manager";
import { PortfolioSummary } from "@/components/investments/portfolio-summary";
import { HideAmountsButton } from "@/components/layout/hide-amounts-button";
import { Skeleton } from "@/components/ui/skeleton";
import { todayWIB } from "@/lib/dates";
import { getPortfolio } from "@/lib/queries/investments";
import { getWallets } from "@/lib/queries/wallets";

export const metadata: Metadata = { title: "Investasi" };

export default function InvestmentPage() {
  return (
    <>
      <header className="flex items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Portofolio Investasi</h1>
        <div className="md:hidden">
          <HideAmountsButton />
        </div>
      </header>
      <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
        <Portfolio />
      </Suspense>
    </>
  );
}

async function Portfolio() {
  await connection();
  const [{ holdings, series }, wallets] = await Promise.all([getPortfolio(), getWallets()]);
  const active = wallets.filter((w) => !w.isArchived);
  const investmentWallets = active.filter((w) => w.investment);

  return (
    <InvestmentManager
      holdings={holdings}
      investmentWallets={investmentWallets.map(({ id, name }) => ({ id, name }))}
      otherWallets={active.filter((w) => !w.investment).map(({ id, name }) => ({ id, name }))}
      today={todayWIB()}
    >
      <PortfolioSummary holdings={holdings} series={series} wallets={investmentWallets} />
    </InvestmentManager>
  );
}
