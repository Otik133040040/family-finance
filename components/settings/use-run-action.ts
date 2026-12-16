"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/errors";

/** Jalankan Server Action dari tombol, hasilnya lewat toast. */
export function useRunAction() {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>, success: string) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) toast.success(success);
      else toast.error(result.error);
    });
  return { pending, run };
}
