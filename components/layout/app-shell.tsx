import type { ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { MonthKey } from "@/lib/dates";
import type { Bill } from "@/lib/queries/bills";
import { BottomNav } from "./bottom-nav";
import { Fab } from "./fab";
import type { AvatarMember } from "./member-avatars";
import { Sidebar } from "./sidebar";
import { TopBar } from "./top-bar";

/** Satu tata letak untuk semua ukuran (PRD §5): bottom tab (HP), rail (tablet), sidebar + top bar (desktop). */
export function AppShell({
  familyName,
  memberName,
  members,
  currentMonth,
  dueBills,
  children,
}: {
  familyName: string;
  memberName: string;
  members: AvatarMember[];
  currentMonth: MonthKey;
  dueBills: Bill[];
  children: ReactNode;
}) {
  return (
      <TooltipProvider>
        <div className="flex min-h-dvh w-full bg-light-background">
          <Sidebar familyName={familyName} />
          <div className="flex min-w-0 flex-1 flex-col pb-24 md:pb-gutter-xl">
            <TopBar familyName={familyName} memberName={memberName} members={members} currentMonth={currentMonth} dueBills={dueBills} />
            <main className="flex flex-1 flex-col gap-gutter-lg px-page-margin md:px-gutter-lg md:pt-gutter-xl lg:px-gutter-xl">
              {children}
            </main>
          </div>
          <Fab />
          <BottomNav />
          <Toaster theme="light" position="top-center" />
        </div>
      </TooltipProvider>
  );
}
