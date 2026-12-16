"use client";

import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";

import { FormAlert } from "@/components/forms/fields";
import { AmountField } from "@/components/money/amount-input";
import { Money } from "@/components/money/money";
import { Icon } from "@/components/ui/icon";
import { createTransaction, updateTransaction } from "@/lib/actions/transactions";
import { NOTE_MAX, transactionSchema, type TransactionType } from "@/lib/actions/schemas/transaction";
import { fromZodError } from "@/lib/errors";
import { formatRupiah } from "@/lib/format";
import { KEYPAD_KEYS, pressKey } from "@/lib/keypad";
import type { TransactionFormData } from "@/lib/queries/transaction-form";
import type { TransactionValues } from "@/lib/queries/transactions";
import { receiptFileError, removeReceipt, uploadReceipt } from "@/lib/receipts";
import { walletEffect } from "@/lib/transactions";
import { cn } from "@/lib/utils";
import { CategoryGrid } from "./category-picker";
import { DateField } from "./date-field";

const LAST_WALLET_KEY = "dk:last-wallet";
const subscribeNothing = () => () => {};
function readLastWallet() {
  try {
    return window.localStorage.getItem(LAST_WALLET_KEY);
  } catch {
    return null;
  }
}

const TYPES: { value: TransactionType; label: string; color: string }[] = [
  { value: "expense", label: "Pengeluaran", color: "text-expense" },
  { value: "income", label: "Pemasukan", color: "text-income" },
  { value: "transfer", label: "Transfer", color: "text-transfer" },
];

const control =
  "h-11 w-full min-w-0 rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md font-body text-body-md text-light-on-surface focus:ring-2 focus:ring-brand-teal focus:outline-none aria-invalid:border-expense";
const chip =
  "flex h-11 min-w-0 items-center justify-center gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-sm font-label text-label-md text-light-on-surface focus-within:ring-2 focus-within:ring-brand-teal";
const fieldLabel = "mb-gutter-xs block font-label text-label-md text-light-on-surface-variant";

/**
 * Form tambah (tanpa `initial`) atau ubah transaksi (PRD F4, F5). Satu state, dua tata letak:
 * HP (< 768px) memakai nominal besar + grid kategori + keypad; tablet/desktop memakai form biasa.
 */
export function TransactionForm({
  data,
  initial,
  onDone,
}: {
  data: TransactionFormData;
  initial?: TransactionValues;
  onDone: () => void;
}) {
  const ids = useId();
  const { wallets, members, categories } = data;

  const start = {
    type: initial?.type ?? "expense",
    amount: initial?.amount ?? 0,
    categoryId: initial?.categoryId ?? null,
    walletChoice: initial?.walletId ?? null,
    toChoice: initial?.toWalletId ?? null,
    memberId: initial?.memberId ?? data.memberId,
    date: initial?.date ?? data.today,
    note: initial?.note ?? "",
    keptReceipt: initial?.receiptPath ?? null,
  };
  const [type, setType] = useState<TransactionType>(start.type);
  const [amount, setAmount] = useState(start.amount);
  const [categoryId, setCategoryId] = useState(start.categoryId);
  const [walletChoice, setWalletChoice] = useState(start.walletChoice);
  const [toChoice, setToChoice] = useState(start.toChoice);
  const [memberId, setMemberId] = useState(start.memberId);
  const [date, setDate] = useState(start.date);
  const [note, setNote] = useState(start.note);
  const [receipt, setReceipt] = useState<File | null>(null);
  /** Struk lama yang dipertahankan saat mengubah. */
  const [keptReceipt, setKeptReceipt] = useState(start.keptReceipt);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const reset = () => {
    setType(start.type);
    setAmount(start.amount);
    setCategoryId(start.categoryId);
    setWalletChoice(start.walletChoice);
    setToChoice(start.toChoice);
    setMemberId(start.memberId);
    setDate(start.date);
    setNote(start.note);
    setReceipt(null);
    setKeptReceipt(start.keptReceipt);
    setErrors({});
    setFormError(null);
  };
  // Cache Components menyimpan halaman yang ditinggalkan (Activity): mulai bersih saat dibuka lagi.
  const resetRef = useRef(reset);
  useLayoutEffect(() => {
    resetRef.current = reset;
  });
  useLayoutEffect(() => () => resetRef.current(), []);

  // Dompet default: terakhir dipakai, atau dompet aktif pertama bila sudah diarsipkan/terhapus.
  const lastWallet = useSyncExternalStore(subscribeNothing, readLastWallet, () => null);
  const findWallet = (id: string | null) => wallets.find((w) => w.id === id);
  const wallet = findWallet(walletChoice) ?? findWallet(lastWallet) ?? wallets[0];
  const toWallet = findWallet(toChoice) ?? wallets.find((w) => w.id !== wallet?.id);

  const kindCategories = categories.filter((c) => c.kind === type);
  const typeColor = TYPES.find((t) => t.value === type)!.color;
  // Saat mengubah, pengaruh transaksi lama dikeluarkan dulu dari saldo.
  const available = wallet ? wallet.balance - (initial ? walletEffect(initial, wallet.id) : 0) : 0;
  const willBeNegative = type !== "income" && amount > 0 && wallet !== undefined && available - amount < 0;
  const hasReceipt = receipt !== null || keptReceipt !== null;
  const error = (field: string) => errors[field]?.[0];

  const pickType = (next: TransactionType) => {
    setType(next);
    setCategoryId(null);
    setErrors({});
    setFormError(null);
  };

  const pickReceipt = (file: File | undefined) => {
    if (!file) return;
    const message = receiptFileError(file);
    if (message) toast.error(message);
    else setReceipt(file);
    if (fileInput.current) fileInput.current.value = "";
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const input = {
      type,
      amount: amount || null,
      walletId: wallet?.id ?? "",
      toWalletId: toWallet?.id ?? "",
      categoryId: categoryId ?? "",
      memberId,
      date,
      note,
      receiptPath: keptReceipt,
    };
    setFormError(null);
    const parsed = transactionSchema.safeParse(input);
    if (!parsed.success) {
      const result = fromZodError(parsed.error);
      if (!result.ok) setErrors(result.fieldErrors ?? {});
      return;
    }
    setErrors({});

    startTransition(async () => {
      let uploaded: string | null = null;
      try {
        if (receipt) uploaded = await uploadReceipt(data.familyId, receipt);
      } catch (cause) {
        console.error("Unggah struk gagal:", cause);
        setFormError("Foto struk gagal diunggah. Coba lagi atau hapus fotonya.");
        return;
      }
      const payload = { ...input, receiptPath: uploaded ?? keptReceipt };
      const action = initial ? updateTransaction(initial.id, payload) : createTransaction(payload);
      const result = await action.catch(() => null);
      if (!result?.ok) {
        // Jangan tinggalkan foto tanpa transaksi.
        if (uploaded) await removeReceipt(uploaded).catch(() => {});
        setErrors(result?.fieldErrors ?? {});
        setFormError(result?.error ?? "Gagal menyimpan. Periksa koneksi lalu coba lagi.");
        return;
      }
      if (!initial) {
        try {
          window.localStorage.setItem(LAST_WALLET_KEY, input.walletId);
        } catch {}
        reset();
      }
      toast.success(initial ? "Perubahan tersimpan" : "Transaksi tersimpan");
      onDone();
    });
  };

  const walletOptions = wallets.map((w) => (
    <option key={w.id} value={w.id}>
      {w.name}
    </option>
  ));

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-gutter-md">
      <div
        role="group"
        aria-label="Jenis transaksi"
        className="grid grid-cols-3 gap-gutter-xs rounded-md bg-light-surface-container-low p-gutter-xs"
      >
        {TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            aria-pressed={type === t.value}
            onClick={() => pickType(t.value)}
            className={cn(
              "h-11 rounded-sm font-label text-label-md transition-colors duration-state-change",
              type === t.value
                ? cn("bg-light-surface-container-lowest shadow-sm", t.color)
                : "text-light-on-surface-variant",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <FormAlert message={formError} />

      {/* Nominal: HP */}
      <div className="flex items-center justify-between gap-gutter-md rounded-lg bg-light-surface-container-low p-gutter-md md:hidden">
        <div className="min-w-0">
          <span className="font-label text-label-sm text-light-on-surface-variant">Nominal</span>
          <p aria-live="polite" className={cn("truncate font-headline text-display-lg-mobile tabular-nums", typeColor)}>
            {formatRupiah(amount)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAmount(0)}
          className="h-11 shrink-0 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md font-label text-label-sm text-light-on-surface-variant"
        >
          Reset
        </button>
      </div>
      {/* Nominal: tablet & desktop */}
      <div className="hidden md:block">
        <AmountField
          label="Nominal (Rp)"
          value={amount || null}
          onChange={(v) => setAmount(v ?? 0)}
          error={error("amount")}
        />
      </div>
      {error("amount") && (
        <p role="alert" className="font-body text-body-sm text-expense md:hidden">
          {error("amount")}
        </p>
      )}

      {type !== "transfer" && (
        <div>
          <div className="md:hidden">
            <p className={fieldLabel}>Kategori</p>
            <CategoryGrid categories={kindCategories} value={categoryId} onChange={setCategoryId} />
          </div>
          <div className="hidden md:block">
            <label htmlFor={`${ids}-category`} className={fieldLabel}>
              Kategori
            </label>
            <select
              id={`${ids}-category`}
              value={categoryId ?? ""}
              onChange={(e) => setCategoryId(e.target.value || null)}
              aria-invalid={error("categoryId") ? true : undefined}
              className={control}
            >
              <option value="">Pilih kategori</option>
              {kindCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {error("categoryId") && (
            <p role="alert" className="mt-gutter-xs font-body text-body-sm text-expense">
              {error("categoryId")}
            </p>
          )}
        </div>
      )}

      <div className={cn("grid gap-gutter-sm md:gap-gutter-md", type === "transfer" ? "grid-cols-2" : "grid-cols-3 md:grid-cols-2")}>
        <div className="min-w-0">
          <label htmlFor={`${ids}-wallet`} className={cn(fieldLabel, type !== "transfer" && "sr-only md:not-sr-only")}>
            {type === "transfer" ? "Dari dompet" : "Dompet"}
          </label>
          <select
            id={`${ids}-wallet`}
            value={wallet?.id ?? ""}
            onChange={(e) => setWalletChoice(e.target.value)}
            className={control}
          >
            {walletOptions}
          </select>
        </div>
        {type === "transfer" && (
          <div className="min-w-0">
            <label htmlFor={`${ids}-to`} className={fieldLabel}>
              Ke dompet
            </label>
            <select
              id={`${ids}-to`}
              value={toWallet?.id ?? ""}
              onChange={(e) => setToChoice(e.target.value)}
              aria-invalid={error("toWalletId") ? true : undefined}
              className={control}
            >
              {walletOptions}
            </select>
          </div>
        )}
        <div className="min-w-0">
          <span className={cn(fieldLabel, type !== "transfer" && "sr-only md:not-sr-only")}>Tanggal</span>
          <DateField value={date} today={data.today} onChange={setDate} className={cn(chip, "w-full")} />
        </div>
        {/* Anggota: pilihan ringkas di HP */}
        <div className={cn("min-w-0 md:hidden", type === "transfer" && "col-span-2")}>
          <label htmlFor={`${ids}-member`} className="sr-only">
            Anggota
          </label>
          <select id={`${ids}-member`} value={memberId} onChange={(e) => setMemberId(e.target.value)} className={control}>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {wallet && (
        <p className="-mt-gutter-xs font-body text-body-sm text-light-on-surface-variant">
          Saldo {wallet.name}: <Money value={wallet.balance} negativeRed />
        </p>
      )}
      {!wallet && <FormAlert message="Belum ada dompet aktif." />}
      {error("toWalletId") && (
        <p role="alert" className="font-body text-body-sm text-expense">
          {error("toWalletId")}
        </p>
      )}
      {willBeNegative && (
        <p role="status" className="flex items-center gap-gutter-xs font-body text-body-sm text-warning">
          <Icon name="warning" className="text-title-md" /> Saldo dompet akan minus
        </p>
      )}

      {/* Anggota: chip di tablet & desktop */}
      <fieldset className="hidden md:block">
        <legend className={fieldLabel}>Anggota</legend>
        <div className="flex flex-wrap gap-gutter-sm">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={memberId === m.id}
              onClick={() => setMemberId(m.id)}
              className={cn(
                "h-11 rounded-full border px-gutter-lg font-label text-label-md",
                memberId === m.id
                  ? "border-brand-teal bg-light-primary-container text-light-on-primary-container"
                  : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface",
              )}
            >
              {m.name}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-3 items-end gap-gutter-sm md:grid-cols-1 md:gap-gutter-md">
        <div className="col-span-2 min-w-0 md:col-span-1">
          <label htmlFor={`${ids}-note`} className={cn(fieldLabel, "sr-only md:not-sr-only")}>
            Catatan
          </label>
          <input
            id={`${ids}-note`}
            value={note}
            maxLength={NOTE_MAX}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan..."
            autoComplete="off"
            className={control}
          />
        </div>
        <div className="flex min-w-0 items-center gap-gutter-xs">
          <label className={cn(chip, "flex-1 cursor-pointer")}>
            <Icon name={hasReceipt ? "check_circle" : "photo_camera"} className="text-body-lg text-light-primary" />
            <span className="truncate md:hidden">{hasReceipt ? "Terlampir" : "Struk"}</span>
            <span className="hidden truncate md:inline">
              {receipt ? receipt.name : keptReceipt ? "Struk tersimpan (ganti)" : "Unggah Foto Struk"}
            </span>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => pickReceipt(e.target.files?.[0])}
            />
          </label>
          {hasReceipt && (
            <button
              type="button"
              onClick={() => {
                setReceipt(null);
                setKeptReceipt(null);
              }} aria-label="Hapus foto struk" className={cn(chip, "w-11 shrink-0")}>
              <Icon name="close" className="text-title-md" />
            </button>
          )}
        </div>
      </div>

      {/* Keypad: HP */}
      <div className="grid grid-cols-3 gap-gutter-xs md:hidden">
        {KEYPAD_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            aria-label={key === "hapus" ? "Hapus digit" : undefined}
            onClick={() => setAmount((a) => pressKey(a, key))}
            className="flex h-11 items-center justify-center rounded-md bg-light-surface-container-low font-headline text-title-md text-light-on-surface active:bg-light-surface-container"
          >
            {key === "hapus" ? <Icon name="backspace" className="text-title-md" /> : key}
          </button>
        ))}
      </div>

      <div data-slot="form-actions" className="flex gap-gutter-sm md:justify-end">
        <button
          type="button"
          onClick={() => {
            reset();
            onDone();
          }}
          className="hidden h-12 rounded-md border border-light-outline-variant px-gutter-xl font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low md:inline-flex md:items-center"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={pending || !wallet}
          aria-busy={pending}
          className="inline-flex h-12 flex-1 items-center justify-center gap-gutter-sm rounded-md bg-light-primary px-gutter-xl font-label text-label-lg text-light-on-primary shadow-sm hover:opacity-90 disabled:opacity-60 md:flex-none"
        >
          {pending && <Icon name="progress_activity" className="animate-spin text-[20px]" />}
          {pending ? (
            "Menyimpan…"
          ) : initial ? (
            "Simpan perubahan"
          ) : (
            <>
              <span className="md:hidden">Simpan Transaksi</span>
              <span className="hidden md:inline">Simpan</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
