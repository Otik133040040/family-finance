import type { Metadata } from "next";
import Link from "next/link";

import { AuthCard } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = { title: "Daftar" };

export default function SignUpPage() {
  return (
    <AuthCard
      title="Buat akun"
      description="Setelah mendaftar, buat keluarga baru atau gabung dengan kode undangan."
      footer={
        <>
          Sudah punya akun?{" "}
          <Link href="/masuk" className="font-label text-label-lg text-light-primary hover:underline">
            Masuk
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AuthCard>
  );
}
