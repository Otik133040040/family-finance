"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import type { z } from "zod";

import type { ActionResult } from "@/lib/errors";

type Options<TIn extends FieldValues, TOut> = {
  schema: z.ZodType<TOut, TIn>;
  action: (input: TIn) => Promise<ActionResult<unknown>>;
  defaultValues: DefaultValues<TIn>;
  onSuccess?: (result: { ok: true; data: unknown }) => void;
};

/**
 * react-hook-form + zod di client, lalu Server Action (yang memvalidasi ulang dengan zod).
 * Pesan error server per kolom dipasang ke kolom form; sisanya ke `formError`.
 */
export function useActionForm<TIn extends FieldValues, TOut>({
  schema,
  action,
  defaultValues,
  onSuccess,
}: Options<TIn, TOut>) {
  const form = useForm<TIn, unknown, TOut>({ resolver: zodResolver(schema), defaultValues });
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onSubmit = form.handleSubmit(() => {
    setFormError(null);
    // Kirim nilai mentah: server memvalidasi ulang dengan skema yang sama.
    const values = form.getValues();
    startTransition(async () => {
      const result = await action(values);
      if (result.ok) {
        onSuccess?.(result);
        return;
      }
      let assigned = false;
      for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
        if (field in (defaultValues as object) && messages[0]) {
          form.setError(field as Path<TIn>, { message: messages[0] });
          assigned = true;
        }
      }
      if (!assigned || !result.fieldErrors) setFormError(result.error);
    });
  });

  return { form, onSubmit, pending, formError, setFormError };
}
