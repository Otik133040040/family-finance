"use client";

import { useState } from "react";

import { Icon } from "@/components/ui/icon";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { categoryTone } from "@/lib/categories";
import type { FormCategory } from "@/lib/queries/transaction-form";
import { cn } from "@/lib/utils";

/** HP: 7 kategori teratas + "Lainnya" (daftar lengkap di bottom sheet). `categories` sudah terurut pemakaian. */
export function CategoryGrid({
  categories,
  value,
  onChange,
}: {
  categories: FormCategory[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const overflow = categories.length > 8;
  let shown = overflow ? categories.slice(0, 7) : categories;
  // Kategori terpilih dari daftar lengkap tetap terlihat di grid.
  const selected = categories.find((c) => c.id === value);
  if (selected && !shown.includes(selected)) shown = [...shown.slice(0, -1), selected];

  return (
    <>
      <div className="grid grid-cols-4 gap-gutter-sm">
        {shown.map((c) => (
          <CategoryButton key={c.id} category={c} selected={c.id === value} onClick={() => onChange(c.id)} />
        ))}
        {overflow && (
          <CategoryButton
            category={{ name: "Lainnya", icon: "more_horiz", color: null }}
            onClick={() => setOpen(true)}
          />
        )}
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto rounded-t-xl pb-gutter-xl">
          <SheetHeader>
            <SheetTitle>Semua kategori</SheetTitle>
            <SheetDescription>Pilih satu kategori.</SheetDescription>
          </SheetHeader>
          <div className="grid grid-cols-4 gap-gutter-sm px-page-margin">
            {categories.map((c) => (
              <CategoryButton
                key={c.id}
                category={c}
                selected={c.id === value}
                onClick={() => {
                  onChange(c.id);
                  setOpen(false);
                }}
              />
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function CategoryButton({
  category,
  selected,
  onClick,
}: {
  category: Pick<FormCategory, "name" | "icon" | "color">;
  selected?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "flex min-w-0 flex-col items-center gap-gutter-xs rounded-md border px-0.5 py-gutter-sm transition-colors duration-state-change",
        selected
          ? "border-brand-teal bg-light-primary-container text-light-on-primary-container"
          : "border-transparent bg-light-surface-container-low text-light-on-surface",
      )}
    >
      <span className={cn("flex size-9 items-center justify-center rounded-md", categoryTone(category.color))}>
        <Icon name={category.icon} className="text-title-md" />
      </span>
      <span className="line-clamp-2 w-full text-center font-label text-label-sm leading-tight break-words">{category.name}</span>
    </button>
  );
}
