import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/queries/session";

export const metadata: Metadata = { title: "Mulai" };

export default function OnboardingPage() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-light-background px-page-margin py-section">
      <AuthCard
        title="Siapkan keluarga Anda"
        description="Buat keluarga baru, atau gabung dengan kode undangan dari pasangan/keluarga."
        footer={
          <span className="inline-flex flex-col items-center gap-gutter-xs">
            Salah akun?
            <SignOutButton />
          </span>
        }
      >
        <Suspense fallback={<Skeleton className="h-80 w-full rounded-md" />}>
          <OnboardingGate />
        </Suspense>
      </AuthCard>
    </main>
  );
}

async function OnboardingGate() {
  const session = await getSession();
  if (!session) redirect("/masuk");
  // Satu akun = tepat satu keluarga.
  if (session.member) redirect("/");
  return <OnboardingForm defaultName={session.fullName ?? ""} />;
}
