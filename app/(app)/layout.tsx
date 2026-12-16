import { connection } from "next/server";
import { Suspense } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { currentMonthKey } from "@/lib/dates";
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
  const [{ family }, members] = await Promise.all([requireMember(), getFamilyMembers()]);
  return (
    <AppShell familyName={family.name} members={members} currentMonth={currentMonthKey()}>
      {children}
    </AppShell>
  );
}
