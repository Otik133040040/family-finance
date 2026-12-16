"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { FormAlert, SubmitButton } from "@/components/forms/fields";
import { AmountField } from "@/components/money/amount-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import {
  copyBudgetsFromPreviousMonth,
  saveBudgets,
} from "@/lib/actions/budgets";
import type { MonthKey } from "@/lib/dates";
import { formatBulan } from "@/lib/format";

type Item = { id: string; name: string; amount: number | null };

function BudgetForm({
  month,
  items,
  onDone,
}: {
  month: MonthKey;
  items: Item[];
  onDone: () => void;
}) {
  const [values, setValues] = useState(
    () => new Map(items.map((i) => [i.id, i.amount])),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    // Hanya kirim yang berubah, supaya tidak menimpa isian anggota lain di kategori yang tidak disentuh.
    const changed = items
      .filter((i) => (values.get(i.id) ?? null) !== i.amount)
      .map((i) => ({ categoryId: i.id, amount: values.get(i.id) ?? null }));
    if (!changed.length) return onDone();
    startTransition(async () => {
      const result = await saveBudgets({ month, items: changed });
      if (!result.ok) return setError(result.error);
      toast.success("Anggaran disimpan");
      onDone();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={error} />
      {items.map((item) => (
        <AmountField
          key={item.id}
          label={item.name}
          value={values.get(item.id) ?? null}
          onChange={(value) => setValues((v) => new Map(v).set(item.id, value))}
        />
      ))}
      <SubmitButton pending={pending} pendingText="Menyimpan…">
        Simpan anggaran
      </SubmitButton>
    </form>
  );
}

const button =
  "inline-flex min-h-11 items-center justify-center gap-gutter-xs rounded-md px-gutter-lg font-label text-label-lg focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none disabled:opacity-60";

export function BudgetActions({
  month,
  items,
}: {
  month: MonthKey;
  items: Item[];
}) {
  const [open, setOpen] = useState(false);
  const [copying, startCopy] = useTransition();

  const copy = () =>
    startCopy(async () => {
      // Kosong di bulan lalu juga dijawab server: "Bulan lalu belum ada anggaran".
      const result = await copyBudgetsFromPreviousMonth(month);
      if (!result.ok) toast.error(result.error);
      else if (result.data === 0)
        toast.info("Semua anggaran bulan lalu sudah terisi");
      else toast.success(`${result.data} anggaran disalin`);
    });

  return (
    <div className="flex flex-wrap gap-gutter-sm">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          className={`${button} bg-light-primary text-light-on-primary shadow-sm`}
        >
          <Icon name="edit" className="text-title-sm" /> Atur anggaran
        </DialogTrigger>
        <DialogContent className="max-h-[92dvh] overflow-y-auto bg-light-surface-container-lowest">
          <DialogHeader>
            <DialogTitle className="font-headline text-title-lg">
              Anggaran {formatBulan(month)}
            </DialogTitle>
            <DialogDescription>
              Kosongkan kategori yang tidak diberi anggaran.
            </DialogDescription>
          </DialogHeader>
          <BudgetForm
            month={month}
            items={items}
            onDone={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
      <button
        type="button"
        onClick={copy}
        disabled={copying}
        aria-busy={copying}
        className={`${button} border border-light-outline-variant bg-light-surface-container-lowest text-light-primary`}
      >
        <Icon name="content_copy" className="text-title-sm" /> Salin dari bulan
        lalu
      </button>
    </div>
  );
}
