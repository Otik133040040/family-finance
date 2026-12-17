import type { Metadata } from "next";
import Link from "next/link";

import { AccountCard } from "@/components/auth/account-card";
import { PageHeader } from "@/components/layout/page-header";
import {
  FamilyNameForm,
  PasswordForm,
  ProfileForm,
} from "@/components/settings/account-forms";
import {
  SettingsCard,
  settingsCard,
} from "@/components/settings/settings-card";
import { Icon } from "@/components/ui/icon";
import { isOwner, requireMember } from "@/lib/queries/session";

export const metadata: Metadata = { title: "Pengaturan" };

const LINKS = [
  {
    href: "/pengaturan/anggota",
    label: "Anggota Keluarga",
    icon: "family_restroom",
  },
  { href: "/pengaturan/kategori", label: "Kategori", icon: "category" },
  { href: "/pengaturan/ai", label: "Tanya AI", icon: "forum" },
];

export default async function SettingsPage() {
  const session = await requireMember();
  const { member, family, email } = session;

  return (
    <>
      <PageHeader title="Pengaturan" />
      <nav
        aria-label="Menu pengaturan"
        className="grid grid-cols-1 gap-gutter-md md:grid-cols-2"
      >
        {LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`${settingsCard} flex min-h-14 items-center justify-between gap-gutter-md p-gutter-lg hover:border-brand-teal`}
          >
            <span className="flex items-center gap-gutter-md font-headline text-title-sm text-light-on-surface">
              <Icon
                name={item.icon}
                className="text-title-lg text-light-primary"
              />{" "}
              {item.label}
            </span>
            <Icon
              name="chevron_right"
              className="text-light-on-surface-variant"
            />
          </Link>
        ))}
      </nav>
      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-2">
        <div className="flex flex-col gap-gutter-lg">
          <SettingsCard title="Profil">
            <ProfileForm
              displayName={member.display_name}
              avatarColor={member.avatar_color}
            />
          </SettingsCard>
          <AccountCard email={email} />
        </div>
        <div className="flex flex-col gap-gutter-lg">
          <SettingsCard title="Keluarga">
            {isOwner(session) ? (
              <FamilyNameForm name={family.name} />
            ) : (
              <p className="font-body text-body-md text-light-on-surface">
                {family.name}
              </p>
            )}
          </SettingsCard>
          <SettingsCard title="Ubah password">
            <PasswordForm />
          </SettingsCard>
        </div>
      </div>
    </>
  );
}
