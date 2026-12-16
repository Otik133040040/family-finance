"use client";

import { useId } from "react";
import { Controller } from "react-hook-form";

import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { AmountField } from "@/components/money/amount-input";
import { createWallet, updateWallet } from "@/lib/actions/wallets";
import { walletFormSchema } from "@/lib/actions/schemas/wallet";
import { cn } from "@/lib/utils";
import { WALLET_TYPE_META, WALLET_TYPES, type WalletWithBalance } from "@/lib/wallets";

/** Form tambah (tanpa `wallet`) atau ubah dompet. */
export function WalletForm({ wallet, onDone }: { wallet?: WalletWithBalance; onDone: () => void }) {
  const typeId = useId();
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: walletFormSchema,
    action: wallet ? updateWallet : createWallet,
    defaultValues: wallet
      ? { id: wallet.id, name: wallet.name, type: wallet.type, openingBalance: wallet.openingBalance }
      : { id: undefined, name: "", type: "bank" as const, openingBalance: 0 },
    onSuccess: onDone,
  });
  const { errors } = form.formState;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={formError} />
      <TextField
        label="Nama dompet"
        placeholder="BCA"
        autoComplete="off"
        maxLength={40}
        error={errors.name?.message}
        {...form.register("name")}
      />
      <fieldset className="flex flex-col gap-gutter-xs" aria-describedby={errors.type ? `${typeId}-error` : undefined}>
        <legend className="mb-gutter-xs font-label text-label-md text-light-on-surface-variant">Tipe</legend>
        <div className="grid grid-cols-3 gap-gutter-sm">
          {WALLET_TYPES.map((type) => (
            <label
              key={type}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-sm text-center font-label text-label-md text-light-on-surface-variant",
                "has-checked:border-brand-teal has-checked:bg-brand-teal-soft has-checked:text-light-primary has-focus-visible:ring-2 has-focus-visible:ring-brand-teal",
              )}
            >
              <input type="radio" value={type} className="sr-only" {...form.register("type")} />
              {WALLET_TYPE_META[type].label}
            </label>
          ))}
        </div>
        {errors.type && (
          <p id={`${typeId}-error`} role="alert" className="font-body text-body-sm text-expense">
            {errors.type.message}
          </p>
        )}
      </fieldset>
      <Controller
        control={form.control}
        name="openingBalance"
        render={({ field }) => (
          <AmountField
            label="Saldo awal (Rp)"
            allowNegative
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            hint={wallet ? "Mengubah saldo awal ikut mengubah saldo sekarang." : "Isi 0 bila dompet masih kosong."}
            error={errors.openingBalance?.message}
          />
        )}
      />
      <SubmitButton pending={pending} pendingText="Menyimpan…">
        {wallet ? "Simpan perubahan" : "Tambah dompet"}
      </SubmitButton>
    </form>
  );
}
