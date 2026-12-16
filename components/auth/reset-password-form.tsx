"use client";

import { FormAlert, PasswordField, SubmitButton } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { updatePassword } from "@/lib/actions/auth";
import { resetPasswordSchema } from "@/lib/actions/schemas/auth";

export function ResetPasswordForm() {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: resetPasswordSchema,
    action: updatePassword,
    defaultValues: { password: "", confirm: "" },
  });
  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={formError} />
      <PasswordField
        label="Password baru"
        autoComplete="new-password"
        hint="Minimal 8 karakter"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <PasswordField
        label="Ulangi password baru"
        autoComplete="new-password"
        error={errors.confirm?.message}
        {...form.register("confirm")}
      />
      <SubmitButton pending={pending} pendingText="Menyimpan…">
        Simpan password
      </SubmitButton>
    </form>
  );
}
