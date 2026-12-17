"use client";

import { useState } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { ChatDialog } from "./chat-dialog";

/** Tombol "Tanya AI": di top bar (tablet & desktop) atau sebagai baris menu di halaman Lainnya. */
export function AskAiButton({ variant }: { variant: "topbar" | "row" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {variant === "topbar" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Tanya AI"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-gutter-xs rounded-md border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md text-light-primary transition-colors duration-state-change hover:border-brand-teal focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none"
        >
          <Icon name="forum" className="text-title-md" />
          <span className="hidden font-label text-label-lg lg:inline">Tanya AI</span>
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-11 w-full items-center justify-between gap-gutter-md py-gutter-md text-left">
          <span className="flex items-center gap-gutter-md">
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-teal-soft text-light-primary")}>
              <Icon name="forum" className="text-title-md" />
            </span>
            <span className="font-headline text-title-sm text-light-on-surface">Tanya AI</span>
          </span>
          <Icon name="chevron_right" className="text-light-on-surface-variant" />
        </button>
      )}
      {open && <ChatDialog onClose={() => setOpen(false)} />}
    </>
  );
}
