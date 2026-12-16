"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fromZodError, type ActionResult } from "@/lib/errors";

export const control =
  "h-12 w-full min-w-0 rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md font-body text-body-md text-light-on-surface focus:ring-2 focus:ring-brand-teal focus:outline-none aria-invalid:border-expense";

export function SelectField({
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
export function useSubmit(onDone: () => void) {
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

export function FormDialog({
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
