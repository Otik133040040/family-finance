import { Suspense } from "react";

import { requireMember } from "@/lib/queries/session";

/** Semua halaman (app): wajib login dan sudah punya keluarga. AppShell menyusul (task 7). */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-light-background" aria-busy="true" />}>
      <MemberGate>{children}</MemberGate>
    </Suspense>
  );
}

async function MemberGate({ children }: { children: React.ReactNode }) {
  await requireMember();
  return <>{children}</>;
}
