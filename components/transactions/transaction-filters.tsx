"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

type Option = { value: string; label: string };

function useParamsNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const apply = (changes: Record<string, string>) => {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("halaman");
    params.delete("id");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return { searchParams, apply };
}

/** Kotak cari HP (tablet & desktop memakai kotak cari di top bar). */
export function SearchBox() {
  const { searchParams, apply } = useParamsNavigation();
  const q = searchParams.get("q") ?? "";
  const [text, setText] = useState(q);
  const [seen, setSeen] = useState(q);
  // URL berubah dari luar (mis. hapus filter): samakan isi kotak.
  if (q !== seen) {
    setSeen(q);
    if (q !== text.trim()) setText(q);
  }

  const applyRef = useRef(apply);
  useEffect(() => {
    applyRef.current = apply;
  });
  useEffect(() => {
    if (text.trim() === q) return;
    const timer = setTimeout(() => applyRef.current({ q: text.trim() }), 350);
    return () => clearTimeout(timer);
  }, [text, q]);

  return (
    <div role="search" className="relative md:hidden">
      <Icon
        name="search"
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-title-md text-light-on-surface-variant"
      />
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Cari transaksi, catatan, kategori..."
        aria-label="Cari transaksi"
        className="h-12 w-full rounded-lg border border-light-outline-variant bg-light-surface-container-lowest pr-gutter-md pl-10 font-body text-body-md text-light-on-surface shadow-card focus:ring-2 focus:ring-brand-teal focus:outline-none"
      />
    </div>
  );
}

export function FilterChips({
  members,
  wallets,
  categories,
}: {
  members: Option[];
  wallets: Option[];
  categories: Option[];
}) {
  const { searchParams, apply } = useParamsNavigation();
  const chips = [
    { key: "anggota", label: "Anggota", icon: "group", options: members },
    { key: "dompet", label: "Dompet", icon: "account_balance_wallet", options: wallets },
    { key: "kategori", label: "Kategori", icon: "category", options: categories },
  ];
  const active = searchParams.has("q") || chips.some((c) => searchParams.has(c.key));

  return (
    <div role="group" aria-label="Filter transaksi" className="flex flex-wrap items-center gap-gutter-sm">
      {chips.map((chip) => {
        const value = searchParams.get(chip.key) ?? "";
        return (
          <label
            key={chip.key}
            className={cn(
              "inline-flex h-11 items-center gap-gutter-xs rounded-full border pl-gutter-md focus-within:ring-2 focus-within:ring-brand-teal",
              value
                ? "border-brand-teal bg-light-primary-container text-light-on-primary-container"
                : "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface",
            )}
          >
            <Icon name={chip.icon} className="text-body-md" />
            <span className="sr-only">Filter {chip.label}</span>
            <select
              value={value}
              onChange={(e) => apply({ [chip.key]: e.target.value })}
              className="h-full max-w-40 rounded-r-full bg-transparent pr-gutter-sm font-label text-label-md focus:outline-none"
            >
              <option value="">{chip.label}</option>
              {chip.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        );
      })}
      {active && (
        <button
          type="button"
          onClick={() => apply({ q: "", anggota: "", dompet: "", kategori: "" })}
          className="inline-flex h-11 items-center gap-gutter-xs rounded-full px-gutter-md font-label text-label-md text-light-primary"
        >
          <Icon name="filter_alt_off" className="text-body-md" /> Hapus filter
        </button>
      )}
    </div>
  );
}
