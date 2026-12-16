import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Buat password baru" };

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Buat password baru" description="Password baru langsung berlaku untuk akun Anda.">
      <ResetPasswordForm />
    </AuthCard>
  );
}
