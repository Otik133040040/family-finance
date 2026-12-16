"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { MemberAvatar } from "@/components/layout/member-avatars";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import {
  AVATAR_COLOR_VALUES,
  memberSchema,
} from "@/lib/actions/schemas/settings";
import { deleteMember, saveMember } from "@/lib/actions/settings";
import { ColorField } from "./color-field";
import { ConfirmDialog } from "./confirm-dialog";
import { settingsCard } from "./settings-card";
import { useRunAction } from "./use-run-action";

export type ManagedMember = {
  id: string;
  display_name: string;
  avatar_color: string;
  role: "owner" | "member";
  user_id: string | null;
};

const iconButton =
  "flex size-11 shrink-0 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none disabled:opacity-50";

function MemberForm({
  member,
  onDone,
}: {
  member?: ManagedMember;
  onDone: () => void;
}) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: memberSchema,
    action: saveMember,
    defaultValues: {
      id: member?.id,
      displayName: member?.display_name ?? "",
      avatarColor:
        AVATAR_COLOR_VALUES.find((c) => c === member?.avatar_color) ??
        ("teal" as const),
    },
    onSuccess: () => {
      toast.success(member ? "Anggota disimpan" : "Anggota ditambahkan");
      onDone();
    },
  });
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-gutter-md"
    >
      <FormAlert message={formError} />
      <TextField
        label="Nama"
        placeholder="Raka"
        maxLength={40}
        autoComplete="off"
        error={form.formState.errors.displayName?.message}
        {...form.register("displayName")}
      />
      <ColorField
        legend="Warna avatar"
        values={AVATAR_COLOR_VALUES}
        register={form.register("avatarColor")}
      />
      <SubmitButton pending={pending} pendingText="Menyimpan…">
        {member ? "Simpan" : "Tambah anggota"}
      </SubmitButton>
    </form>
  );
}

export function MemberManager({
  members,
  canManage,
  selfId,
}: {
  members: ManagedMember[];
  canManage: boolean;
  selfId: string;
}) {
  const [form, setForm] = useState<{ member?: ManagedMember } | null>(null);
  const [toDelete, setToDelete] = useState<ManagedMember | null>(null);
  const { pending, run } = useRunAction();

  return (
    <section
      className={`${settingsCard} flex flex-col gap-gutter-sm p-gutter-lg`}
    >
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-headline text-title-lg text-light-on-surface">
          Anggota ({members.length})
        </h2>
        {canManage && (
          <button
            type="button"
            onClick={() => setForm({})}
            className="inline-flex min-h-11 items-center gap-gutter-xs rounded-md bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none"
          >
            <Icon name="person_add" className="text-title-sm" /> Tambah tanpa
            login
          </button>
        )}
      </div>

      <ul className="divide-y divide-light-outline-variant">
        {members.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between gap-gutter-sm py-gutter-sm"
          >
            <span className="flex min-w-0 items-center gap-gutter-md">
              <MemberAvatar member={m} />
              <span className="min-w-0">
                <span className="block truncate font-headline text-title-sm text-light-on-surface">
                  {m.display_name}
                  {m.id === selfId && " (Anda)"}
                </span>
                <span className="block font-body text-body-sm text-light-on-surface-variant">
                  {m.role === "owner"
                    ? "Pemilik"
                    : m.user_id
                      ? "Anggota"
                      : "Tanpa login"}
                </span>
              </span>
            </span>
            {canManage && (
              <span className="flex">
                <button
                  type="button"
                  className={iconButton}
                  aria-label={`Ubah ${m.display_name}`}
                  onClick={() => setForm({ member: m })}
                >
                  <Icon name="edit" className="text-title-md" />
                </button>
                {m.id !== selfId && (
                  <button
                    type="button"
                    className={iconButton}
                    disabled={pending}
                    aria-label={`Hapus ${m.display_name}`}
                    onClick={() => setToDelete(m)}
                  >
                    <Icon name="delete" className="text-title-md" />
                  </button>
                )}
              </span>
            )}
          </li>
        ))}
      </ul>

      <Dialog
        open={form !== null}
        onOpenChange={(open) => !open && setForm(null)}
      >
        <DialogContent className="max-h-[92dvh] overflow-y-auto bg-light-surface-container-lowest">
          <DialogHeader>
            <DialogTitle className="font-headline text-title-lg">
              {form?.member ? "Ubah anggota" : "Tambah anggota tanpa login"}
            </DialogTitle>
            <DialogDescription>
              {form?.member
                ? "Nama ini tampil di transaksi."
                : "Untuk anak atau anggota tanpa akun. Namanya bisa dipilih saat mencatat."}
            </DialogDescription>
          </DialogHeader>
          {form && (
            <MemberForm member={form.member} onDone={() => setForm(null)} />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        title={`Hapus ${toDelete?.display_name ?? ""}?`}
        description={
          toDelete?.user_id
            ? "Akunnya kehilangan akses ke keluarga ini."
            : "Anggota yang sudah punya transaksi tidak bisa dihapus."
        }
        confirmLabel="Hapus"
        onConfirm={() => {
          const id = toDelete?.id;
          run(() => deleteMember(id), "Anggota dihapus");
        }}
        onClose={() => setToDelete(null)}
      />
    </section>
  );
}
