import { Suspense } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMember } from "@/lib/queries/session";

// Beranda sementara; diganti dashboard di task 11.
export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-gutter-md bg-light-background px-page-margin text-center">
      <span className="flex size-16 items-center justify-center rounded-lg bg-brand-teal-soft">
        <Icon name="account_balance_wallet" filled className="text-display-lg text-brand-teal" />
      </span>
      <Suspense fallback={<Skeleton className="h-16 w-64" />}>
        <Greeting />
      </Suspense>
      <SignOutButton />
    </main>
  );
}

async function Greeting() {
  const { member, family } = await requireMember();
  return (
    <div className="flex flex-col gap-gutter-xs">
      <h1 className="font-headline text-headline-lg text-light-on-surface">Halo, {member.display_name}</h1>
      <p className="font-body text-body-md text-light-on-surface-variant">{family.name}</p>
    </div>
  );
}
