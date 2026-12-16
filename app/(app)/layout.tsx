import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { currentMonthKey } from "@/lib/dates";
import { getDueBills } from "@/lib/queries/bills";
import { getFamilyMembers } from "@/lib/queries/members";
import { requireMember } from "@/lib/queries/session";

/** Semua halaman (app): wajib login dan sudah punya keluarga, dibungkus AppShell. */
export default function AppLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh flex-1 bg-light-background" aria-busy="true" />}>
      <Shell>
        {children}
        {modal}
      </Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  await connection();
  const [{ family, member }, members, dueBills] = await Promise.all([requireMember(), getFamilyMembers(), getDueBills()]);
  return (
    <AppShell familyName={family.name} memberName={member.display_name} members={members} currentMonth={currentMonthKey()} dueBills={dueBills}>
      {children}
    </AppShell>
  );
}
