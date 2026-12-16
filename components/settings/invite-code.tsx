"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Icon } from "@/components/ui/icon";
import { regenerateInviteCode } from "@/lib/actions/settings";
import { ConfirmDialog } from "./confirm-dialog";
import { SettingsCard } from "./settings-card";
import { useRunAction } from "./use-run-action";

const button =
  "inline-flex min-h-11 items-center gap-gutter-xs rounded-md border border-light-outline-variant px-gutter-lg font-label text-label-lg text-light-primary focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none disabled:opacity-60";

export function InviteCode({
  code,
  canRegenerate,
}: {
  code: string;
  canRegenerate: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const { pending, run } = useRunAction();

  const copy = () =>
    navigator.clipboard.writeText(code).then(
      () => toast.success("Kode disalin"),
      () => toast.error("Tidak bisa menyalin. Salin kodenya secara manual"),
    );

  return (
    <SettingsCard
      title="Kode undangan"
      description="Bagikan ke anggota keluarga yang mau bergabung."
    >
      <p className="rounded-md bg-light-surface-container-low px-gutter-lg py-gutter-md text-center font-headline text-headline-lg tracking-widest text-light-on-surface select-all">
        {code}
      </p>
      <div className="flex flex-wrap gap-gutter-sm">
        <button type="button" onClick={copy} className={button}>
          <Icon name="content_copy" className="text-title-sm" /> Salin
        </button>
        {canRegenerate && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={pending}
            className={button}
          >
            <Icon name="refresh" className="text-title-sm" /> Buat kode baru
          </button>
        )}
      </div>
      <ConfirmDialog
        open={confirming}
        title="Buat kode undangan baru?"
        description="Kode lama langsung tidak berlaku."
        confirmLabel="Ya, buat baru"
        onConfirm={() => run(regenerateInviteCode, "Kode undangan baru dibuat")}
        onClose={() => setConfirming(false)}
      />
    </SettingsCard>
  );
}
