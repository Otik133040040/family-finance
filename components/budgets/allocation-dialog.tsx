"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { updateAllocation } from "@/lib/actions/budgets";
import { BUCKETS, type Allocation } from "@/lib/calc/allocation";
import { cn } from "@/lib/utils";

const LABELS = {
  kebutuhan: "Kebutuhan",
  tabungan: "Tabungan",
  investasi: "Investasi",
  keinginan: "Keinginan",
};

function AllocationForm({
  allocation,
  onDone,
}: {
  allocation: Allocation;
  onDone: () => void;
}) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(BUCKETS.map((b) => [b, String(allocation[b])])),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const total = BUCKETS.reduce((sum, b) => sum + Number(values[b] || 0), 0);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (total !== 100) return setError("Total persen alokasi harus 100%");
    startTransition(async () => {
      const result = await updateAllocation(
        Object.fromEntries(BUCKETS.map((b) => [b, Number(values[b] || 0)])),
      );
      if (!result.ok) return setError(result.error);
      toast.success("Alokasi disimpan");
      onDone();
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-gutter-md">
      <FormAlert message={error} />
      <div className="grid grid-cols-2 gap-gutter-md">
        {BUCKETS.map((bucket) => (
          <TextField
            key={bucket}
            label={`${LABELS[bucket]} (%)`}
            inputMode="numeric"
            autoComplete="off"
            className="tabular-nums"
            value={values[bucket]}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 3);
              setValues((v) => ({ ...v, [bucket]: digits }));
            }}
          />
        ))}
      </div>
      <p
        aria-live="polite"
        className={cn(
          "font-label text-label-md tabular-nums",
          total === 100 ? "text-income" : "text-expense",
        )}
      >
        Total {total}% {total !== 100 && "· harus 100%"}
      </p>
      <SubmitButton pending={pending} pendingText="Menyimpan…">
        Simpan alokasi
      </SubmitButton>
    </form>
  );
}

export function AllocationDialog({ allocation }: { allocation: Allocation }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex min-h-11 shrink-0 items-center gap-gutter-xs rounded-full bg-brand-teal-soft px-gutter-md font-label text-label-md text-light-primary focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none">
        <Icon name="tune" className="text-title-sm" /> Ubah persen
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto bg-light-surface-container-lowest">
        <DialogHeader>
          <DialogTitle className="font-headline text-title-lg">
            Ubah alokasi gaji
          </DialogTitle>
          <DialogDescription>
            Berlaku untuk semua bulan. Total harus 100%.
          </DialogDescription>
        </DialogHeader>
        <AllocationForm allocation={allocation} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
