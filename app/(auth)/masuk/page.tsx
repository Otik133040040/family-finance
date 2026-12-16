import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = { title: "Masuk" };

export default function SignInPage() {
  return (
    <AuthCard
      title="Masuk"
      description="Catat dan pantau keuangan keluarga bersama."
      footer={
        <>
          Belum punya akun?{" "}
          <Link href="/daftar" className="font-label text-label-lg text-light-primary hover:underline">
            Daftar
          </Link>
        </>
      }
    >
      <Suspense>
        <SignInForm />
      </Suspense>
    </AuthCard>
  );
}
