"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormAlert, SubmitButton, TextField } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { categorySchema } from "@/lib/actions/schemas/settings";
import { saveCategory, setCategoryArchived } from "@/lib/actions/settings";
import { BUCKETS } from "@/lib/calc/allocation";
import { categoryTone } from "@/lib/categories";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "@/lib/category-options";
import { cn } from "@/lib/utils";
import { ColorField } from "./color-field";
import { settingsCard } from "./settings-card";
import { useRunAction } from "./use-run-action";

export type ManagedCategory = {
  id: string;
  name: string;
  kind: "expense" | "income";
  icon: string;
  color: string | null;
  bucket: string | null;
  is_archived: boolean;
};

const KIND_LABELS = { expense: "Pengeluaran", income: "Pemasukan" } as const;
const BUCKET_LABELS: Record<string, string> = {
  kebutuhan: "Kebutuhan",
  tabungan: "Tabungan",
  investasi: "Investasi",
  keinginan: "Keinginan",
  "": "Tidak ada",
};

const chip =
  "relative flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-light-outline-variant bg-light-surface-container-low px-gutter-md font-label text-label-md text-light-on-surface-variant has-checked:border-brand-teal has-checked:bg-brand-teal-soft has-checked:text-light-primary has-focus-visible:ring-2 has-focus-visible:ring-brand-teal";
const iconButton =
  "flex size-11 shrink-0 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none disabled:opacity-50";

function CategoryForm({
  category,
  kind,
  onDone,
}: {
  category?: ManagedCategory;
  kind: ManagedCategory["kind"];
  onDone: () => void;
}) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: categorySchema,
    action: saveCategory,
    defaultValues: {
      id: category?.id,
      name: category?.name ?? "",
      kind: category?.kind ?? kind,
      icon:
        CATEGORY_ICONS.find((i) => i === category?.icon) ??
        ("more_horiz" as const),
      color:
        CATEGORY_COLORS.find((c) => c === category?.color) ?? ("" as const),
      bucket: BUCKETS.find((b) => b === category?.bucket) ?? ("" as const),
    },
    onSuccess: () => {
      toast.success(category ? "Kategori disimpan" : "Kategori ditambahkan");
      onDone();
    },
  });
  const currentKind = category?.kind ?? kind;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-gutter-md"
    >
      <FormAlert message={formError} />
      <TextField
        label="Nama kategori"
        maxLength={40}
        autoComplete="off"
        error={form.formState.errors.name?.message}
        {...form.register("name")}
      />
      <fieldset>
        <legend className="mb-gutter-xs font-label text-label-md text-light-on-surface-variant">
          Ikon
        </legend>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-gutter-xs">
          {CATEGORY_ICONS.map((icon) => (
            <label key={icon} className={cn(chip, "px-0")}>
              <input
                type="radio"
                value={icon}
                className="sr-only"
                aria-label={icon}
                {...form.register("icon")}
              />
              <Icon name={icon} className="text-title-lg" />
            </label>
          ))}
        </div>
      </fieldset>
      <ColorField
        legend="Warna"
        values={[...CATEGORY_COLORS, ""]}
        register={form.register("color")}
      />
      {currentKind === "expense" && (
        <fieldset>
          <legend className="mb-gutter-xs font-label text-label-md text-light-on-surface-variant">
            Amplop alokasi gaji
          </legend>
          <div className="flex flex-wrap gap-gutter-xs">
            {[...BUCKETS, ""].map((bucket) => (
              <label key={bucket} className={chip}>
                <input
                  type="radio"
                  value={bucket}
                  className="sr-only"
                  {...form.register("bucket")}
                />
                {BUCKET_LABELS[bucket]}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <SubmitButton pending={pending} pendingText="Menyimpan…">
        {category ? "Simpan" : "Tambah kategori"}
      </SubmitButton>
    </form>
  );
}

export function CategoryManager({
  categories,
  canManage,
}: {
  categories: ManagedCategory[];
  canManage: boolean;
}) {
  const [kind, setKind] = useState<ManagedCategory["kind"]>("expense");
  const [form, setForm] = useState<{ category?: ManagedCategory } | null>(null);
  const { pending, run } = useRunAction();

  const ofKind = categories.filter((c) => c.kind === kind);
  const groups = [
    { title: null, items: ofKind.filter((c) => !c.is_archived) },
    { title: "Diarsipkan", items: ofKind.filter((c) => c.is_archived) },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div
          role="group"
          aria-label="Jenis kategori"
          className="flex gap-gutter-xs"
        >
          {(["expense", "income"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={kind === value}
              onClick={() => setKind(value)}
              className={cn(
                "min-h-11 rounded-full border px-gutter-lg font-label text-label-lg focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none",
                kind === value
                  ? "border-brand-teal bg-brand-teal-soft text-light-primary"
                  : "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant",
              )}
            >
              {KIND_LABELS[value]}
            </button>
          ))}
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setForm({})}
            className="inline-flex min-h-11 items-center gap-gutter-xs rounded-md bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary focus-visible:ring-2 focus-visible:ring-brand-teal focus-visible:outline-none"
          >
            <Icon name="add" className="text-title-sm" /> Tambah kategori
          </button>
        )}
      </div>

      {groups.map(
        ({ title, items }) =>
          items.length > 0 && (
            <section
              key={title ?? "aktif"}
              className="flex flex-col gap-gutter-sm"
            >
              {title && (
                <h2 className="font-headline text-title-md text-light-on-surface-variant">
                  {title}
                </h2>
              )}
              <ul
                className={`${settingsCard} divide-y divide-light-outline-variant px-gutter-md`}
              >
                {items.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-gutter-sm py-gutter-sm"
                  >
                    <span className="flex min-w-0 items-center gap-gutter-md">
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-md",
                          categoryTone(c.color),
                        )}
                      >
                        <Icon name={c.icon} className="text-title-md" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-headline text-title-sm text-light-on-surface">
                          {c.name}
                        </span>
                        {c.kind === "expense" && (
                          <span className="block font-body text-body-sm text-light-on-surface-variant">
                            {c.bucket
                              ? BUCKET_LABELS[c.bucket]
                              : "Tanpa amplop"}
                          </span>
                        )}
                      </span>
                    </span>
                    {canManage && (
                      <span className="flex">
                        <button
                          type="button"
                          className={iconButton}
                          aria-label={`Ubah ${c.name}`}
                          onClick={() => setForm({ category: c })}
                        >
                          <Icon name="edit" className="text-title-md" />
                        </button>
                        <button
                          type="button"
                          className={iconButton}
                          disabled={pending}
                          aria-label={`${c.is_archived ? "Pulihkan" : "Arsipkan"} ${c.name}`}
                          onClick={() =>
                            run(
                              () => setCategoryArchived(c.id, !c.is_archived),
                              c.is_archived
                                ? "Kategori dipulihkan"
                                : "Kategori diarsipkan",
                            )
                          }
                        >
                          <Icon
                            name={c.is_archived ? "unarchive" : "archive"}
                            className="text-title-md"
                          />
                        </button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}

      <Dialog
        open={form !== null}
        onOpenChange={(open) => !open && setForm(null)}
      >
        <DialogContent className="max-h-[92dvh] overflow-y-auto bg-light-surface-container-lowest">
          <DialogHeader>
            <DialogTitle className="font-headline text-title-lg">
              {form?.category
                ? "Ubah kategori"
                : `Tambah kategori ${KIND_LABELS[kind].toLowerCase()}`}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Nama, ikon, warna, dan amplop kategori.
            </DialogDescription>
          </DialogHeader>
          {form && (
            <CategoryForm
              category={form.category}
              kind={kind}
              onDone={() => setForm(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
