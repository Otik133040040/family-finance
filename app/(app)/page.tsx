import { connection } from "next/server";
import { Suspense } from "react";

import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { HideAmountsButton } from "@/components/layout/hide-amounts-button";
import { MemberAvatarStack } from "@/components/layout/member-avatars";
import { MonthPicker } from "@/components/layout/month-picker";
import { NotificationsButton } from "@/components/layout/notifications-button";
import { currentMonthKey, parseMonthParam } from "@/lib/dates";
import { formatBulan } from "@/lib/format";
import { getDueBills } from "@/lib/queries/bills";
import { getFamilyMembers } from "@/lib/queries/members";
import { requireMember } from "@/lib/queries/session";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  await connection();
  const [{ member, family }, members, dueBills, params] = await Promise.all([
    requireMember(),
    getFamilyMembers(),
    getDueBills(),
    searchParams,
  ]);
  const month = parseMonthParam(params.bulan);

  return (
    <>
      <header className="flex items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
        <div className="flex min-w-0 items-center gap-gutter-md">
          <div className="md:hidden">
            <MemberAvatarStack members={members} max={3} />
          </div>
          <div className="min-w-0">
            <p className="truncate font-body text-body-sm text-light-on-surface-variant md:hidden">{family.name}</p>
            <h1 className="truncate font-headline text-headline-md text-light-on-surface md:text-headline-lg">
              Halo, {member.display_name}
            </h1>
            <p className="hidden font-body text-body-md text-light-on-surface-variant md:block">
              Ringkasan keuangan keluarga bulan {formatBulan(month)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-gutter-sm md:hidden">
          <HideAmountsButton />
          <NotificationsButton bills={dueBills} />
        </div>
      </header>
      <MonthPicker currentMonth={currentMonthKey()} className="self-start lg:hidden" />
      <Suspense key={month} fallback={<DashboardSkeleton />}>
        <Dashboard month={month} />
      </Suspense>
    </>
  );
}
