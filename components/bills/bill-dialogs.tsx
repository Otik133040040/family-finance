"use client";

import { useState } from "react";

import { DateField } from "@/components/transactions/date-field";
import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { AmountField } from "@/components/money/amount-input";
import { control, FormDialog, SelectField, useSubmit } from "@/components/forms/form-dialog";
import { createBill, payBill, updateBill } from "@/lib/actions/bills";
import { billSchema, BILL_NAME_MAX, payBillSchema, RECURRENCE_LABELS, RECURRENCES } from "@/lib/actions/schemas/bill";
import type { Recurrence } from "@/lib/calc/bills";
import type { DateKey } from "@/lib/dates";
import type { Bill } from "@/lib/queries/bills";
import type { TransactionFormData } from "@/lib/queries/transaction-form";

const expenseOptions = (data: TransactionFormData) => data.categories.filter((c) => c.kind === "expense");
/** Dompet/kategori tagihan yang sudah diarsipkan dikosongkan supaya dipilih ulang. */
const keepIfActive = (id: string | null, options: { id: string }[]) => options.find((o) => o.id === id)?.id ?? "";

export function BillFormDialog({ bill, data, onClose }: { bill: Bill | null; data: TransactionFormData; onClose: () => void }) {
  const categories = expenseOptions(data);
  const [name, setName] = useState(bill?.name ?? "");
  const [amount, setAmount] = useState<number | null>(bill?.amount ?? null);
  const [categoryId, setCategoryId] = useState(keepIfActive(bill?.categoryId ?? null, categories));
  const [walletId, setWalletId] = useState(bill ? keepIfActive(bill.walletId, data.wallets) : (data.wallets[0]?.id ?? ""));
  const [recurrence, setRecurrence] = useState<Recurrence>(bill?.recurrence ?? "monthly");
  const [nextDueDate, setNextDueDate] = useState<DateKey>(bill?.nextDueDate ?? data.today);
  const { pending, error, fieldError, submit } = useSubmit(onClose);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { name, amount: amount ?? 0, categoryId, walletId, recurrence, nextDueDate };
    submit(
      billSchema.safeParse(input),
      () => (bill ? updateBill(bill.id, input) : createBill(input)),
      "Tagihan disimpan",
    );
  };

  return (
    <FormDialog
      title={bill ? "Ubah tagihan" : "Tambah tagihan"}
      description="Pengingat muncul di aplikasi 3 hari sebelum jatuh tempo."
      onClose={onClose}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />
        <TextField
          label="Nama tagihan"
          maxLength={BILL_NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldError("name")}
        />
        <AmountField label="Nominal (Rp)" value={amount} onChange={setAmount} error={fieldError("amount")} />
        <SelectField
          label="Kategori"
          placeholder="Pilih kategori"
          value={categoryId}
          onChange={setCategoryId}
          options={categories}
          error={fieldError("categoryId")}
        />
        <SelectField
          label="Dibayar dari"
          placeholder="Pilih dompet"
          value={walletId}
          onChange={setWalletId}
          options={data.wallets}
          error={fieldError("walletId")}
        />
        <SelectField
          label="Pengulangan"
          value={recurrence}
          onChange={(v) => setRecurrence(v as Recurrence)}
          options={RECURRENCES.map((id) => ({ id, name: RECURRENCE_LABELS[id] }))}
        />
        <TextField
          label={recurrence === "once" ? "Jatuh tempo" : "Jatuh tempo berikutnya"}
          type="date"
          value={nextDueDate}
          onChange={(e) => setNextDueDate(e.target.value)}
          error={fieldError("nextDueDate")}
        />
        <SubmitButton pending={pending} pendingText="Menyimpan…">
          Simpan tagihan
        </SubmitButton>
      </form>
    </FormDialog>
  );
}

export function PayBillDialog({ bill, data, onClose }: { bill: Bill; data: TransactionFormData; onClose: () => void }) {
  const categories = expenseOptions(data);
  const [amount, setAmount] = useState<number | null>(bill.amount);
  const [categoryId, setCategoryId] = useState(keepIfActive(bill.categoryId, categories));
  const [walletId, setWalletId] = useState(keepIfActive(bill.walletId, data.wallets) || (data.wallets[0]?.id ?? ""));
  const [memberId, setMemberId] = useState(data.memberId);
  const [date, setDate] = useState<DateKey>(data.today);
  const { pending, error, fieldError, submit } = useSubmit(onClose);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const input = { billId: bill.id, dueDate: bill.nextDueDate, amount: amount ?? 0, walletId, categoryId, memberId, date };
    submit(payBillSchema.safeParse(input), () => payBill(input), "Tagihan dibayar dan tercatat sebagai pengeluaran");
  };

  return (
    <FormDialog title={`Bayar ${bill.name}`} description="Disimpan sebagai transaksi pengeluaran." onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
        <FormAlert message={error} />
        <AmountField label="Nominal (Rp)" value={amount} onChange={setAmount} error={fieldError("amount")} />
        <SelectField
          label="Dompet"
          placeholder="Pilih dompet"
          value={walletId}
          onChange={setWalletId}
          options={data.wallets}
          error={fieldError("walletId")}
        />
        <SelectField
          label="Kategori"
          placeholder="Pilih kategori"
          value={categoryId}
          onChange={setCategoryId}
          options={categories}
          error={fieldError("categoryId")}
        />
        <SelectField label="Anggota" value={memberId} onChange={setMemberId} options={data.members} />
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface-variant">Tanggal bayar</span>
          <DateField
            value={date}
            today={data.today}
            onChange={setDate}
            className={`${control} flex items-center gap-gutter-sm`}
          />
        </div>
        <SubmitButton pending={pending} pendingText="Menyimpan…">
          Bayar tagihan
        </SubmitButton>
      </form>
    </FormDialog>
  );
}
