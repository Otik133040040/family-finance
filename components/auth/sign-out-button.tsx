"use client";

import { useTransition } from "react";

import { Icon } from "@/components/ui/icon";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

export function SignOutButton({ className }: { className?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => signOut())}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-gutter-sm rounded-md px-gutter-md font-label text-label-lg text-expense transition-colors duration-state-change hover:bg-expense-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-teal disabled:opacity-60",
        className,
      )}
    >
      <Icon name="logout" className="text-[20px]" />
      {pending ? "Keluar…" : "Keluar"}
    </button>
  );
}
