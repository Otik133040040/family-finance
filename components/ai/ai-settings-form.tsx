"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { FormAlert, PasswordField, SubmitButton, TextField } from "@/components/forms/fields";
import { SelectField } from "@/components/forms/form-dialog";
import { ConfirmDialog } from "@/components/settings/confirm-dialog";
import { deleteAiSettings, saveAiSettings } from "@/lib/actions/ai";
import {
  AI_PROVIDERS,
  AI_TIERS,
  DAILY_LIMIT_DEFAULT,
  DAILY_LIMIT_PRESETS,
  PROVIDER_META,
  TIER_META,
  type AiProvider,
  type AiTier,
} from "@/lib/ai/models";
import { aiSettingsSchema } from "@/lib/ai/schemas";
import type { AiStatus } from "@/lib/queries/ai";

const UNLIMITED = "unlimited";
const CUSTOM = "custom";

/** Pilihan batas harian: nilai preset, "tanpa batas", atau angka sendiri. */
function limitChoice(limit: number | null): string {
  if (limit === null) return UNLIMITED;
  return (DAILY_LIMIT_PRESETS as readonly number[]).includes(limit) ? String(limit) : CUSTOM;
}

export function AiSettingsForm({ status }: { status: AiStatus }) {
  const [provider, setProvider] = useState<AiProvider>(status.provider ?? "gemini");
  const [tier, setTier] = useState<AiTier>(status.tier ?? "hemat");
  const [apiKey, setApiKey] = useState("");
  const [choice, setChoice] = useState(limitChoice(status.enabled ? status.dailyLimit : DAILY_LIMIT_DEFAULT));
  const [custom, setCustom] = useState(String(status.dailyLimit ?? DAILY_LIMIT_DEFAULT));
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const [removing, startRemoving] = useTransition();

  const sameProvider = status.enabled && status.provider === provider;

  const dailyLimit = (): number | null => (choice === UNLIMITED ? null : choice === CUSTOM ? Number(custom) : Number(choice));

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setFields({});
    const input = { provider, tier, apiKey, dailyLimit: dailyLimit() };
    const parsed = aiSettingsSchema.safeParse(input);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0] ?? "_")] ??= issue.message;
      setFields(next);
      return;
    }
    if (!sameProvider && !parsed.data.apiKey) {
      setFields({ apiKey: "Isi kunci API untuk penyedia ini" });
      return;
    }
    startTransition(async () => {
      const result = await saveAiSettings(input);
      if (result.ok) {
        setApiKey("");
        toast.success("Pengaturan AI disimpan");
      } else {
        const first = Object.entries(result.fieldErrors ?? {})[0];
        if (first?.[1][0]) setFields({ [first[0]]: first[1][0] });
        else setError(result.error);
      }
    });
  };

  return (
    <>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />

        <SelectField
          label="Penyedia AI"
          value={provider}
          onChange={(v) => {
            setProvider(v as AiProvider);
            setApiKey("");
          }}
          options={AI_PROVIDERS.map((p) => ({ id: p, name: PROVIDER_META[p].label }))}
        />

        <PasswordField
          label={sameProvider ? "Kunci API (kosongkan bila tidak diganti)" : "Kunci API"}
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          placeholder={sameProvider && status.keyHint ? `Tersimpan: …${status.keyHint}` : PROVIDER_META[provider].keyPlaceholder}
          error={fields.apiKey}
          hint={sameProvider ? undefined : "Kunci diuji dulu ke penyedia, lalu disimpan terenkripsi. Tidak akan ditampilkan lagi."}
        />

        <SelectField
          label="Model"
          value={tier}
          onChange={(v) => setTier(v as AiTier)}
          options={AI_TIERS.map((t) => ({ id: t, name: `${TIER_META[t].label}: ${TIER_META[t].hint}` }))}
          error={fields.tier}
        />

        <SelectField
          label="Batas pertanyaan per hari (seluruh keluarga)"
          value={choice}
          onChange={setChoice}
          options={[
            ...DAILY_LIMIT_PRESETS.map((n) => ({ id: String(n), name: `${n} pertanyaan${n === DAILY_LIMIT_DEFAULT ? " (disarankan)" : ""}` })),
            { id: CUSTOM, name: "Angka sendiri…" },
            { id: UNLIMITED, name: "Tanpa batas" },
          ]}
          error={choice === CUSTOM ? undefined : fields.dailyLimit}
        />
        {choice === CUSTOM && (
          <TextField
            label="Jumlah pertanyaan per hari"
            inputMode="numeric"
            value={custom}
            onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))}
            error={fields.dailyLimit}
          />
        )}
        {choice === UNLIMITED && (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Tanpa batas dari aplikasi, jadi biaya mengikuti pemakaian di akun penyedia Anda. Jawaban tetap dibatasi panjangnya.
          </p>
        )}

        <SubmitButton pending={pending} pendingText="Menguji kunci…">
          {status.enabled ? "Simpan perubahan" : "Uji kunci & simpan"}
        </SubmitButton>
      </form>

      {status.enabled && (
        <div className="flex flex-col gap-gutter-sm border-t border-light-outline-variant pt-gutter-md">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Aktif: {PROVIDER_META[status.provider ?? "gemini"].label}, model {status.modelId}, kunci …{status.keyHint}. Dipakai hari ini:{" "}
            {status.usedToday}
            {status.dailyLimit !== null ? ` dari ${status.dailyLimit}` : ""} pertanyaan.
          </p>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={removing}
            className="inline-flex min-h-11 w-fit items-center rounded-md px-gutter-md font-label text-label-lg text-expense hover:bg-expense-container disabled:opacity-60"
          >
            Hapus kunci & matikan AI
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Hapus kunci AI?"
        description="Kunci dihapus dari aplikasi dan tombol Tanya AI tidak bisa dipakai sampai kunci diisi lagi. Kunci di situs penyedia tidak ikut terhapus; cabut di sana bila perlu."
        confirmLabel="Hapus"
        onClose={() => setConfirmDelete(false)}
        onConfirm={() =>
          startRemoving(async () => {
            const result = await deleteAiSettings();
            setConfirmDelete(false);
            if (result.ok) toast.success("Kunci AI dihapus");
            else toast.error(result.error);
          })
        }
      />
    </>
  );
}
