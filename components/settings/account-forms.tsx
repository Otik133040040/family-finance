"use client";

import { toast } from "sonner";

import {
  FormAlert,
  PasswordField,
  SubmitButton,
  TextField,
} from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { resetPasswordSchema } from "@/lib/actions/schemas/auth";
import {
  AVATAR_COLOR_VALUES,
  familyNameSchema,
  profileSchema,
} from "@/lib/actions/schemas/settings";
import {
  changePassword,
  updateFamilyName,
  updateProfile,
} from "@/lib/actions/settings";
import { ColorField } from "./color-field";

export function ProfileForm({
  displayName,
  avatarColor,
}: {
  displayName: string;
  avatarColor: string;
}) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: profileSchema,
    action: updateProfile,
    defaultValues: {
      displayName,
      avatarColor:
        AVATAR_COLOR_VALUES.find((c) => c === avatarColor) ?? ("teal" as const),
    },
    onSuccess: () => toast.success("Profil disimpan"),
  });
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-gutter-md"
    >
      <FormAlert message={formError} />
      <TextField
        label="Nama tampilan"
        maxLength={40}
        autoComplete="name"
        error={form.formState.errors.displayName?.message}
        {...form.register("displayName")}
      />
      <ColorField
        legend="Warna avatar"
        values={AVATAR_COLOR_VALUES}
        register={form.register("avatarColor")}
      />
      <SubmitButton pending={pending} pendingText="Menyimpan…">
        Simpan profil
      </SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: resetPasswordSchema,
    action: changePassword,
    defaultValues: { password: "", confirm: "" },
    onSuccess: () => {
      form.reset();
      toast.success("Password diubah");
    },
  });
  const { errors } = form.formState;
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-gutter-md"
    >
      <FormAlert message={formError} />
      <PasswordField
        label="Password baru"
        autoComplete="new-password"
        hint="Minimal 8 karakter."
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
        Ubah password
      </SubmitButton>
    </form>
  );
}

export function FamilyNameForm({ name }: { name: string }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: familyNameSchema,
    action: updateFamilyName,
    defaultValues: { familyName: name },
    onSuccess: () => toast.success("Nama keluarga disimpan"),
  });
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-gutter-md"
    >
      <FormAlert message={formError} />
      <TextField
        label="Nama keluarga"
        maxLength={80}
        autoComplete="off"
        error={form.formState.errors.familyName?.message}
        {...form.register("familyName")}
      />
      <SubmitButton pending={pending} pendingText="Menyimpan…">
        Simpan nama keluarga
      </SubmitButton>
    </form>
  );
}
