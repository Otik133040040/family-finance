"use client";

import { useState } from "react";

import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { control, FormDialog, SelectField, useSubmit } from "@/components/forms/form-dialog";
import { AmountField } from "@/components/money/amount-input";
import { Money } from "@/components/money/money";
import { useRunAction } from "@/components/settings/use-run-action";
import { DateField } from "@/components/transactions/date-field";
import { Icon } from "@/components/ui/icon";
import { addContribution, deleteContribution, saveGoal } from "@/lib/actions/goals";
import { contributionSchema, GOAL_ICONS, GOAL_NAME_MAX, goalSchema } from "@/lib/actions/schemas/goal";
import type { DateKey } from "@/lib/dates";
import { formatTanggal } from "@/lib/format";
import type { Goal } from "@/lib/queries/goals";

export type Option = { id: string; name: string };

export function GoalFormDialog({
  goal,
  targetWallets,
  today,
  onClose,
}: {
  goal: Goal | null;
  targetWallets: Option[];
  today: DateKey;
  onClose: () => void;
}) {
  const [name, setName] = useState(goal?.name ?? "");
  const [icon, setIcon] = useState(goal?.icon === undefined || goal.icon === "savings" ? "flag" : goal.icon);
  const [targetAmount, setTargetAmount] = useState<number | null>(goal?.targetAmount ?? null);
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? `${Number(today.slice(0, 4)) + 1}${today.slice(4, 7)}-01`);
  const [walletId, setWalletId] = useState(targetWallets.find((w) => w.id === goal?.walletId)?.id ?? "");
  const { pending, error, fieldError, submit } = useSubmit(onClose);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { name, icon, targetAmount: targetAmount ?? 0, targetDate, walletId: walletId || null };
    submit(goalSchema.safeParse(input), () => saveGoal(goal?.id ?? null, input), "Target disimpan");
  };

  return (
    <FormDialog
      title={goal ? "Ubah target" : "Tambah target"}
      description="Saran nabung dihitung dari sisa waktu sampai tanggal target."
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />
        <TextField
          label="Nama target"
          placeholder="Mis. Dana Darurat"
          maxLength={GOAL_NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldError("name")}
        />
        <SelectField label="Ikon" value={icon} onChange={setIcon} options={[...GOAL_ICONS]} />
        <AmountField label="Nominal target (Rp)" value={targetAmount} onChange={setTargetAmount} error={fieldError("targetAmount")} />
        <TextField
          label="Tanggal target"
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          error={fieldError("targetDate")}
        />
        <SelectField
          label="Disimpan di (opsional)"
          value={walletId}
          onChange={setWalletId}
          options={[{ id: "", name: "Tidak ditentukan" }, ...targetWallets]}
        />
        <SubmitButton pending={pending} pendingText="Menyimpan…">
          Simpan target
        </SubmitButton>
      </form>
    </FormDialog>
  );
}

export function ContributionDialog({
  goal,
  wallets,
  members,
  memberId: currentMember,
  today,
  onClose,
}: {
  goal: Goal;
  wallets: Option[];
  members: Option[];
  memberId: string;
  today: DateKey;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState<number | null>(null);
  const [date, setDate] = useState<DateKey>(today);
  const [memberId, setMemberId] = useState(currentMember);
  const [sourceWalletId, setSourceWalletId] = useState("");
  const { pending, error, fieldError, submit } = useSubmit(onClose);
  const destination = wallets.find((w) => w.id === goal.walletId);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { goalId: goal.id, amount: amount ?? 0, date, memberId, sourceWalletId: sourceWalletId || null };
    submit(contributionSchema.safeParse(input), () => addContribution(input), "Setoran dicatat");
  };

  return (
    <FormDialog title={`Setor ke ${goal.name}`} description="Menambah jumlah terkumpul target ini." onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />
        <AmountField label="Nominal (Rp)" value={amount} onChange={setAmount} error={fieldError("amount")} />
        {destination ? (
          <SelectField
            label="Sumber dana"
            value={sourceWalletId}
            onChange={setSourceWalletId}
            options={[
              { id: "", name: "Catat saja, tanpa transfer" },
              ...wallets
                .filter((w) => w.id !== destination.id)
                .map((w) => ({ id: w.id, name: `${w.name} → ${destination.name}` })),
            ]}
          />
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Dicatat tanpa transfer. Pilih dompet lewat Ubah target bila ingin sekalian mencatat transfer.
          </p>
        )}
        <SelectField label="Anggota" value={memberId} onChange={setMemberId} options={members} />
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">Tanggal</span>
          <DateField value={date} today={today} onChange={setDate} className={`${control} flex items-center gap-gutter-sm`} />
        </div>
        <SubmitButton pending={pending} pendingText="Menyimpan…">
          Simpan setoran
        </SubmitButton>
      </form>
    </FormDialog>
  );
}

export function HistoryDialog({ goal, members, onClose }: { goal: Goal; members: Option[]; onClose: () => void }) {
  const { pending, run } = useRunAction();
  return (
    <FormDialog
      title={`Riwayat ${goal.name}`}
      description="Menghapus setoran tidak menghapus transfer yang sudah tercatat."
      onClose={onClose}
    >
      {goal.contributions.length === 0 ? (
        <p className="font-body text-body-md text-light-on-surface-variant">Belum ada setoran.</p>
      ) : (
        <ul className="divide-y divide-light-outline-variant">
          {goal.contributions.map((c) => (
            <li key={c.id} className="flex items-center gap-gutter-sm py-gutter-xs">
              <span className="min-w-0 flex-1">
                <Money value={c.amount} className="block font-headline text-title-sm text-light-on-surface" />
                <span className="block font-body text-body-sm text-light-on-surface-variant">
                  {formatTanggal(`${c.date}T12:00:00+07:00`)} · {members.find((m) => m.id === c.memberId)?.name ?? "—"}
                </span>
              </span>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => deleteContribution(c.id), "Setoran dihapus")}
                aria-label={`Hapus setoran ${formatTanggal(`${c.date}T12:00:00+07:00`)}`}
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal disabled:opacity-50"
              >
                <Icon name="delete" className="text-title-md" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </FormDialog>
  );
}
