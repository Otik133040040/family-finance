"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { DateField } from "@/components/transactions/date-field";
import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { AmountField } from "@/components/money/amount-input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createBill, payBill, updateBill } from "@/lib/actions/bills";
import { billSchema, BILL_NAME_MAX, payBillSchema, RECURRENCE_LABELS, RECURRENCES } from "@/lib/actions/schemas/bill";
import type { Recurrence } from "@/lib/calc/bills";
import type { DateKey } from "@/lib/dates";
import { fromZodError, type ActionResult } from "@/lib/errors";
import type { Bill } from "@/lib/queries/bills";
import type { TransactionFormData } from "@/lib/queries/transaction-form";

const control =
  "h-12 w-full min-w-0 rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md font-body text-body-md text-light-on-surface focus:ring-2 focus:ring-brand-teal focus:outline-none aria-invalid:border-expense";

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { id: string; name: string }[];
  placeholder?: string;
  error?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className="font-label text-label-md text-light-on-surface-variant">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} className={control}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="font-body text-body-sm text-expense">
          {error}
        </p>
      )}
    </div>
  );
}

/** Validasi di browser, lalu Server Action; pesan per kolom atau toast sukses. */
function useSubmit(onDone: () => void) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});

  const submit = (
    check: { success: true } | { success: false; error: Parameters<typeof fromZodError>[0] },
    action: () => Promise<ActionResult>,
    success: string,
  ) => {
    setError(null);
    setFields({});
    const show = (result: Extract<ActionResult, { ok: false }>) => {
      setError(result.error);
      setFields(result.fieldErrors ?? {});
    };
    if (!check.success) {
      const result = fromZodError(check.error);
      if (!result.ok) show(result);
      return;
    }
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return show(result);
      toast.success(success);
      onDone();
    });
  };

  return { pending, error, fieldError: (name: string) => fields[name]?.[0], submit };
}

function Shell({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto bg-light-surface-container-lowest">
        <DialogHeader>
          <DialogTitle className="font-headline text-title-lg">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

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
    <Shell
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
    </Shell>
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
    <Shell title={`Bayar ${bill.name}`} description="Disimpan sebagai transaksi pengeluaran." onClose={onClose}>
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
    </Shell>
  );
}
