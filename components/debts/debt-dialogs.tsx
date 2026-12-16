"use client";

import { useState } from "react";

import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { control, FormDialog, SelectField, useSubmit } from "@/components/forms/form-dialog";
import { AmountField } from "@/components/money/amount-input";
import { Money } from "@/components/money/money";
import { useRunAction } from "@/components/settings/use-run-action";
import { DateField } from "@/components/transactions/date-field";
import { Icon } from "@/components/ui/icon";
import { createDebt, deleteDebtPayment, payDebt, updateDebt } from "@/lib/actions/debts";
import {
  DEBT_NOTE_MAX,
  debtDetailsSchema,
  debtPaymentSchema,
  newDebtSchema,
  PARTY_MAX,
} from "@/lib/actions/schemas/debt";
import type { DebtDirection } from "@/lib/calc/debts";
import type { DateKey } from "@/lib/dates";
import { formatTanggal } from "@/lib/format";
import type { Debt } from "@/lib/queries/debts";
import type { TransactionFormData } from "@/lib/queries/transaction-form";

export const dateLabel = (date: DateKey) => formatTanggal(`${date}T12:00:00+07:00`);

function DateRow({ label, value, today, onChange }: { label: string; value: DateKey; today: DateKey; onChange: (v: DateKey) => void }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <span className="font-label text-label-md text-light-on-surface-variant">{label}</span>
      <DateField value={value} today={today} onChange={onChange} className={`${control} flex items-center gap-gutter-sm`} />
    </div>
  );
}

export function DebtFormDialog({
  debt,
  direction,
  data,
  onClose,
}: {
  debt: Debt | null;
  direction: DebtDirection;
  data: TransactionFormData;
  onClose: () => void;
}) {
  const owing = direction === "utang";
  const [party, setParty] = useState(debt?.party ?? "");
  const [principal, setPrincipal] = useState<number | null>(null);
  const [date, setDate] = useState<DateKey>(data.today);
  const [dueDate, setDueDate] = useState(debt?.dueDate ?? "");
  const [note, setNote] = useState(debt?.note ?? "");
  const [walletId, setWalletId] = useState("");
  const { pending, error, fieldError, submit } = useSubmit(onClose);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const details = { party, dueDate: dueDate || null, note };
    if (debt) return submit(debtDetailsSchema.safeParse(details), () => updateDebt(debt.id, details), "Catatan disimpan");
    const input = { ...details, direction, principal: principal ?? 0, date, walletId: walletId || null };
    submit(newDebtSchema.safeParse(input), () => createDebt(input), owing ? "Utang dicatat" : "Piutang dicatat");
  };

  return (
    <FormDialog
      title={debt ? "Ubah catatan" : owing ? "Tambah utang" : "Tambah piutang"}
      description={
        debt
          ? "Nominal tidak bisa diubah. Bila salah, hapus lalu catat ulang."
          : owing
            ? "Uang yang keluarga pinjam atau masih harus dibayar."
            : "Uang yang orang lain pinjam dari keluarga."
      }
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />
        <TextField
          label={owing ? "Berutang kepada" : "Dipinjam oleh"}
          maxLength={PARTY_MAX}
          value={party}
          onChange={(e) => setParty(e.target.value)}
          error={fieldError("party")}
        />
        {!debt && (
          <>
            <AmountField label="Nominal (Rp)" value={principal} onChange={setPrincipal} error={fieldError("principal")} />
            <SelectField
              label={owing ? "Uang pinjaman masuk ke" : "Uang diambil dari"}
              value={walletId}
              onChange={setWalletId}
              options={[{ id: "", name: "Tidak mengubah saldo dompet" }, ...data.wallets]}
            />
            <DateRow label="Tanggal pinjam" value={date} today={data.today} onChange={setDate} />
          </>
        )}
        <TextField
          label="Jatuh tempo (opsional)"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          error={fieldError("dueDate")}
        />
        <TextField
          label="Catatan (opsional)"
          maxLength={DEBT_NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={fieldError("note")}
        />
        <SubmitButton pending={pending} pendingText="Menyimpan…">
          Simpan
        </SubmitButton>
      </form>
    </FormDialog>
  );
}

export function PayDebtDialog({ debt, data, onClose }: { debt: Debt; data: TransactionFormData; onClose: () => void }) {
  const owing = debt.direction === "utang";
  const [amount, setAmount] = useState<number | null>(null);
  const [date, setDate] = useState<DateKey>(data.today);
  const [walletId, setWalletId] = useState(data.wallets[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState("");
  const [memberId, setMemberId] = useState(data.memberId);
  const { pending, error, fieldError, submit } = useSubmit(onClose);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = {
      debtId: debt.id,
      amount: amount ?? 0,
      date,
      walletId: walletId || null,
      categoryId: categoryId || null,
      memberId,
    };
    submit(debtPaymentSchema.safeParse(input), () => payDebt(input), "Pembayaran dicatat");
  };

  return (
    <FormDialog
      title={owing ? `Bayar ${debt.party}` : `Terima dari ${debt.party}`}
      description={owing ? "Mengurangi sisa utang." : "Mengurangi sisa piutang."}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />
        <AmountField label="Nominal (Rp)" value={amount} onChange={setAmount} error={fieldError("amount")} />
        <button type="button" onClick={() => setAmount(debt.remaining)} className="min-h-11 self-start font-label text-label-md text-light-primary">
          Lunasi sisanya: <Money value={debt.remaining} />
        </button>
        <SelectField
          label={owing ? "Dibayar dari" : "Masuk ke"}
          value={walletId}
          onChange={setWalletId}
          options={[{ id: "", name: "Tidak mengubah saldo dompet" }, ...data.wallets]}
          error={fieldError("walletId")}
        />
        {owing && (
          <SelectField
            label="Masuk anggaran?"
            value={categoryId}
            onChange={setCategoryId}
            options={[
              { id: "", name: "Tidak, bukan pengeluaran" },
              ...data.categories.filter((c) => c.kind === "expense").map((c) => ({ id: c.id, name: `Ya, kategori ${c.name}` })),
            ]}
          />
        )}
        {categoryId && <SelectField label="Anggota" value={memberId} onChange={setMemberId} options={data.members} />}
        <DateRow label="Tanggal" value={date} today={data.today} onChange={setDate} />
        <SubmitButton pending={pending} pendingText="Menyimpan…">
          Simpan pembayaran
        </SubmitButton>
      </form>
    </FormDialog>
  );
}

export function PaymentHistoryDialog({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const { pending, run } = useRunAction();
  return (
    <FormDialog
      title={`Riwayat ${debt.party}`}
      description="Pembayaran yang tercatat sebagai pengeluaran dihapus lewat halaman Transaksi."
      onClose={onClose}
    >
      {debt.payments.length === 0 ? (
        <p className="font-body text-body-md text-light-on-surface-variant">Belum ada pembayaran.</p>
      ) : (
        <ul className="divide-y divide-light-outline-variant">
          {debt.payments.map((p) => (
            <li key={p.id} className="flex items-center gap-gutter-sm py-gutter-xs">
              <span className="min-w-0 flex-1">
                <Money value={p.amount} className="block font-headline text-title-sm text-light-on-surface" />
                <span className="block font-body text-body-sm text-light-on-surface-variant">
                  {dateLabel(p.date)}
                  {p.asExpense && " · tercatat di Transaksi"}
                </span>
              </span>
              {!p.asExpense && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => deleteDebtPayment(p.id), "Pembayaran dihapus")}
                  aria-label={`Hapus pembayaran ${dateLabel(p.date)}`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal disabled:opacity-50"
                >
                  <Icon name="delete" className="text-title-md" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </FormDialog>
  );
}
