import { connection } from "next/server";

import { HideAmountsButton } from "@/components/layout/hide-amounts-button";
import { MemberAvatarStack } from "@/components/layout/member-avatars";
import { MonthPicker } from "@/components/layout/month-picker";
import { NotificationsButton } from "@/components/layout/notifications-button";
import { WalletStrip } from "@/components/wallets/wallet-strip";
import { currentMonthKey } from "@/lib/dates";
import { getFamilyMembers } from "@/lib/queries/members";
import { requireMember } from "@/lib/queries/session";
import { getWallets } from "@/lib/queries/wallets";

// Isi dashboard dibuat di task 11; header HP sudah sesuai desain.
export default async function HomePage() {
  await connection();
  const [{ member, family }, members, wallets] = await Promise.all([
    requireMember(),
    getFamilyMembers(),
    getWallets(),
  ]);

  return (
    <>
      <header className="flex items-center justify-between gap-gutter-md pt-gutter-lg md:pt-0">
        <div className="flex min-w-0 items-center gap-gutter-md">
          <div className="md:hidden">
            <MemberAvatarStack members={members} max={3} />
          </div>
          <div className="min-w-0">
            <p className="truncate font-body text-body-sm text-light-on-surface-variant">{family.name}</p>
            <h1 className="truncate font-headline text-headline-md text-light-on-surface">
              Halo, {member.display_name}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-gutter-sm md:hidden">
          <HideAmountsButton />
          <NotificationsButton />
        </div>
      </header>
      <MonthPicker currentMonth={currentMonthKey()} className="self-start lg:hidden" />
      <WalletStrip wallets={wallets} />
      <p className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg font-body text-body-md text-light-on-surface-variant shadow-card">
        Ringkasan keuangan keluarga akan tampil di sini.
      </p>
    </>
  );
}
