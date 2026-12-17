import type { Metadata } from "next";
import Link from "next/link";

import { AskAiButton } from "@/components/ai/ask-ai-button";
import { AccountCard } from "@/components/auth/account-card";
import { MemberAvatar } from "@/components/layout/member-avatars";
import { PageHeader } from "@/components/layout/page-header";
import { RedirectOnDesktop } from "@/components/layout/redirect-on-desktop";
import { Icon } from "@/components/ui/icon";
import { getFamilyMembers } from "@/lib/queries/members";
import { requireMember } from "@/lib/queries/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Lainnya" };

const SHORTCUTS = [
  { href: "/investasi", label: "Investasi", icon: "trending_up", tone: "bg-brand-teal-soft text-light-primary" },
  { href: "/target", label: "Target Tabungan", icon: "flag", tone: "bg-cat-edu-bg text-cat-edu-fg" },
];

const MENU = [
  { href: "/dompet", label: "Dompet", icon: "account_balance_wallet", tone: "bg-brand-teal-soft text-light-primary" },
  { href: "/tagihan", label: "Tagihan", icon: "event_repeat", tone: "bg-cat-shopping-bg text-cat-shopping-fg" },
  { href: "/utang", label: "Utang & Piutang", icon: "swap_horizontal_circle", tone: "bg-expense-container text-expense" },
  { href: "/zakat", label: "Zakat & Sedekah", icon: "volunteer_activism", tone: "bg-income-container text-income" },
  { href: "/laporan", label: "Laporan", icon: "bar_chart", tone: "bg-transfer-container text-transfer" },
  { href: "/pengaturan/anggota", label: "Anggota Keluarga", icon: "family_restroom", tone: "bg-cat-food-bg text-cat-food-fg" },
  { href: "/pengaturan/kategori", label: "Kategori", icon: "category", tone: "bg-cat-bills-bg text-cat-bills-fg" },
  { href: "/impor", label: "Impor & Backup", icon: "cloud_upload", tone: "bg-cat-transport-bg text-cat-transport-fg" },
  { href: "/panduan", label: "Panduan", icon: "help", tone: "bg-brand-teal-soft text-light-primary" },
  { href: "/pengaturan", label: "Pengaturan", icon: "settings", tone: "bg-light-surface-container text-light-on-surface-variant" },
];

const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";

export default async function MorePage() {
  const [{ family, member, email }, members] = await Promise.all([requireMember(), getFamilyMembers()]);

  return (
    <>
      <RedirectOnDesktop />
      <PageHeader title="Lainnya" />

      <Link href="/pengaturan/anggota" className={cn(card, "flex items-center justify-between gap-gutter-md p-gutter-lg")}>
        <span className="flex min-w-0 items-center gap-gutter-md">
          <MemberAvatar member={member} size="lg" />
          <span className="min-w-0">
            <span className="block truncate font-headline text-title-md text-light-on-surface">{family.name}</span>
            <span className="block truncate font-body text-body-sm text-light-on-surface-variant">
              {members.map((m) => m.display_name).join(", ")} · Paket Keluarga
            </span>
          </span>
        </span>
        <Icon name="chevron_right" className="text-light-on-surface-variant" />
      </Link>

      <section aria-label="Fitur perencanaan" className="grid grid-cols-2 gap-gutter-md">
        {SHORTCUTS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(card, "flex items-center gap-gutter-md p-gutter-md transition-colors duration-state-change hover:border-brand-teal")}
          >
            <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md", item.tone)}>
              <Icon name={item.icon} className="text-title-md" />
            </span>
            <span className="font-headline text-title-sm text-light-on-surface">{item.label}</span>
          </Link>
        ))}
      </section>

      <nav aria-label="Menu lainnya" className={cn(card, "flex flex-col divide-y divide-light-outline-variant px-gutter-md py-gutter-xs")}>
        <AskAiButton variant="row" />
        {MENU.map((item) => (
          <Link key={item.href} href={item.href} className="flex min-h-11 items-center justify-between gap-gutter-md py-gutter-md">
            <span className="flex items-center gap-gutter-md">
              <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", item.tone)}>
                <Icon name={item.icon} className="text-title-md" />
              </span>
              <span className="font-headline text-title-sm text-light-on-surface">{item.label}</span>
            </span>
            <Icon name="chevron_right" className="text-light-on-surface-variant" />
          </Link>
        ))}
      </nav>

      <AccountCard email={email} />
    </>
  );
}
