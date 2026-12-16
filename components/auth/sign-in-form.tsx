"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { FormAlert, PasswordField, SubmitButton, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { signIn } from "@/lib/actions/auth";
import { signInSchema } from "@/lib/actions/schemas/auth";

export function SignInForm() {
  const next = useSearchParams().get("next") ?? undefined;
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: signInSchema,
    action: signIn,
    defaultValues: { email: "", password: "", next },
  });
  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={formError} />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="nama@email.com"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <Link
        href="/lupa-password"
        className="-my-gutter-sm inline-flex min-h-11 items-center self-end font-label text-label-md text-light-primary hover:underline"
      >
        Lupa password?
      </Link>
      <SubmitButton pending={pending} pendingText="Masuk…">
        Masuk
      </SubmitButton>
    </form>
  );
}
