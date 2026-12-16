import { SettingsCard } from "@/components/settings/settings-card";
import { SignOutButton } from "./sign-out-button";

/** Kartu akun yang sedang dipakai, dengan tombol Keluar (Pengaturan & Lainnya). */
export function AccountCard({ email }: { email: string | null }) {
  return (
    <SettingsCard title="Akun">
      {email && <p className="truncate font-body text-body-md text-light-on-surface-variant">{email}</p>}
      <SignOutButton className="w-full border border-expense" />
    </SettingsCard>
  );
}
