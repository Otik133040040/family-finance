"use client";

import { FormAlert, PasswordField, SubmitButton, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { signUp } from "@/lib/actions/auth";
import { signUpSchema } from "@/lib/actions/schemas/auth";

export function SignUpForm() {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: signUpSchema,
    action: signUp,
    defaultValues: { name: "", email: "", password: "" },
  });
  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={formError} />
      <TextField label="Nama" autoComplete="name" placeholder="Budi Santoso" error={errors.name?.message} {...form.register("name")} />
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
        autoComplete="new-password"
        hint="Minimal 8 karakter"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <SubmitButton pending={pending} pendingText="Mendaftar…">
        Daftar
      </SubmitButton>
    </form>
  );
}
