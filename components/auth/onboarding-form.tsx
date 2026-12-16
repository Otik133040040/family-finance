"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { createFamily, joinFamily } from "@/lib/actions/family";
import { createFamilySchema, joinFamilySchema } from "@/lib/actions/schemas/auth";

const tabClass =
  "h-11 flex-1 rounded-sm font-label text-label-lg text-light-on-surface-variant transition-colors duration-state-change data-[state=active]:bg-light-surface-container-lowest data-[state=active]:text-light-primary data-[state=active]:shadow-sm";

export function OnboardingForm({ defaultName }: { defaultName: string }) {
  return (
    <Tabs defaultValue="buat" className="flex flex-col gap-gutter-lg">
      <TabsList className="grid h-auto w-full group-data-horizontal/tabs:h-auto grid-cols-2 gap-gutter-xs rounded-md bg-light-surface-container-low p-gutter-xs">
        <TabsTrigger value="buat" className={tabClass}>
          Buat keluarga baru
        </TabsTrigger>
        <TabsTrigger value="gabung" className={tabClass}>
          Gabung keluarga
        </TabsTrigger>
      </TabsList>
      <TabsContent value="buat">
        <CreateFamilyForm defaultName={defaultName} />
      </TabsContent>
      <TabsContent value="gabung">
        <JoinFamilyForm defaultName={defaultName} />
      </TabsContent>
    </Tabs>
  );
}

function CreateFamilyForm({ defaultName }: { defaultName: string }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: createFamilySchema,
    action: createFamily,
    defaultValues: { familyName: "", displayName: defaultName },
  });
  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={formError} />
      <TextField
        label="Nama keluarga"
        placeholder="Keluarga Santoso"
        autoComplete="off"
        error={errors.familyName?.message}
        {...form.register("familyName")}
      />
      <TextField
        label="Nama tampilan Anda"
        placeholder="Budi"
        autoComplete="nickname"
        hint="Nama ini terlihat oleh anggota keluarga lain."
        error={errors.displayName?.message}
        {...form.register("displayName")}
      />
      <p className="font-body text-body-sm text-light-on-surface-variant">
        Anda menjadi pemilik keluarga. Kategori bawaan dan dompet &quot;Kas&quot; dibuat otomatis.
      </p>
      <SubmitButton pending={pending} pendingText="Membuat keluarga…">
        Buat keluarga
      </SubmitButton>
    </form>
  );
}

function JoinFamilyForm({ defaultName }: { defaultName: string }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: joinFamilySchema,
    action: joinFamily,
    defaultValues: { inviteCode: "", displayName: defaultName },
  });
  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={formError} />
      <TextField
        label="Kode undangan"
        placeholder="AB12CD34"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={8}
        className="font-headline text-title-md uppercase tracking-[0.2em] tabular-nums"
        hint="8 karakter dari pemilik keluarga (Pengaturan → Anggota Keluarga)."
        error={errors.inviteCode?.message}
        {...form.register("inviteCode")}
      />
      <TextField
        label="Nama tampilan Anda"
        placeholder="Sari"
        autoComplete="nickname"
        error={errors.displayName?.message}
        {...form.register("displayName")}
      />
      <SubmitButton pending={pending} pendingText="Bergabung…">
        Gabung keluarga
      </SubmitButton>
    </form>
  );
}
