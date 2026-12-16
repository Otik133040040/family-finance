"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { requestPasswordReset } from "@/lib/actions/auth";
import { forgotPasswordSchema, LINK_EXPIRED } from "@/lib/actions/schemas/auth";

export function ForgotPasswordForm() {
  const linkExpired = useSearchParams().get("error") === "link";
  const [sent, setSent] = useState<string | null>(null);
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: forgotPasswordSchema,
    action: requestPasswordReset,
    defaultValues: { email: "" },
    onSuccess: (result) => setSent(String(result.data)),
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={formError ?? (linkExpired && !sent ? LINK_EXPIRED : null)} />
      <FormAlert message={sent} tone="success" />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="nama@email.com"
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      <SubmitButton pending={pending} pendingText="Mengirim…">
        Kirim tautan reset
      </SubmitButton>
    </form>
  );
}
