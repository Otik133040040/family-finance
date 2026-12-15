import type { Metadata } from "next";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { formatPercent, formatRupiah, formatRupiahCompact, formatTanggal } from "@/lib/format";

// Halaman sementara untuk memeriksa design system (task 2). Dihapus saat rilis MVP (task 14).
export const metadata: Metadata = { title: "Token desain" };

const colorGroups: { title: string; swatches: { name: string; className: string }[] }[] = [
  {
    title: "Merek",
    swatches: [
      { name: "brand-teal", className: "bg-brand-teal" },
      { name: "brand-teal-soft", className: "bg-brand-teal-soft" },
      { name: "light-primary", className: "bg-light-primary" },
      { name: "light-primary-container", className: "bg-light-primary-container" },
      { name: "light-background", className: "bg-light-background" },
      { name: "light-surface-container-low", className: "bg-light-surface-container-low" },
      { name: "light-outline-variant", className: "bg-light-outline-variant" },
      { name: "light-on-surface", className: "bg-light-on-surface" },
    ],
  },
  {
    title: "Uang",
    swatches: [
      { name: "income", className: "bg-income" },
      { name: "income-container", className: "bg-income-container" },
      { name: "expense", className: "bg-expense" },
      { name: "expense-container", className: "bg-expense-container" },
      { name: "transfer", className: "bg-transfer" },
      { name: "transfer-container", className: "bg-transfer-container" },
      { name: "warning", className: "bg-warning" },
      { name: "warning-container", className: "bg-warning-container" },
    ],
  },
  {
    title: "Kategori",
    swatches: [
      { name: "cat-food", className: "bg-cat-food-bg text-cat-food-fg" },
      { name: "cat-transport", className: "bg-cat-transport-bg text-cat-transport-fg" },
      { name: "cat-bills", className: "bg-cat-bills-bg text-cat-bills-fg" },
      { name: "cat-edu", className: "bg-cat-edu-bg text-cat-edu-fg" },
      { name: "cat-health", className: "bg-cat-health-bg text-cat-health-fg" },
      { name: "cat-shopping", className: "bg-cat-shopping-bg text-cat-shopping-fg" },
    ],
  },
];

const typeScale = [
  { name: "display-lg", className: "font-display text-display-lg" },
  { name: "display-lg-mobile", className: "font-display text-display-lg-mobile" },
  { name: "headline-lg", className: "font-headline text-headline-lg" },
  { name: "headline-md", className: "font-headline text-headline-md" },
  { name: "title-lg", className: "font-title text-title-lg" },
  { name: "title-md", className: "font-title text-title-md" },
  { name: "title-sm", className: "font-title text-title-sm" },
  { name: "body-lg", className: "font-body text-body-lg" },
  { name: "body-md", className: "font-body text-body-md" },
  { name: "body-sm", className: "font-body text-body-sm" },
  { name: "label-lg", className: "font-label text-label-lg" },
  { name: "label-md", className: "font-label text-label-md" },
  { name: "label-sm", className: "font-label text-label-sm" },
];

const radii = [
  { name: "rounded-sm · 8px", className: "rounded-sm" },
  { name: "rounded-md · 12px", className: "rounded-md" },
  { name: "rounded-lg · 16px", className: "rounded-lg" },
  { name: "rounded-xl · 24px", className: "rounded-xl" },
  { name: "rounded-full", className: "rounded-full" },
];

const categoryIcons = [
  { icon: "restaurant", className: "bg-cat-food-bg text-cat-food-fg" },
  { icon: "directions_car", className: "bg-cat-transport-bg text-cat-transport-fg" },
  { icon: "receipt", className: "bg-cat-bills-bg text-cat-bills-fg" },
  { icon: "school", className: "bg-cat-edu-bg text-cat-edu-fg" },
  { icon: "medical_services", className: "bg-cat-health-bg text-cat-health-fg" },
  { icon: "shopping_basket", className: "bg-cat-shopping-bg text-cat-shopping-fg" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-card">
      <h2 className="mb-gutter-md font-title text-title-md text-light-on-surface">{title}</h2>
      {children}
    </section>
  );
}

export default function TokensPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-section px-page-margin py-gutter-xl">
      <header className="flex items-center gap-gutter-sm">
        <Icon name="account_balance_wallet" filled className="text-headline-lg text-brand-teal" />
        <h1 className="font-headline text-headline-lg">Token desain Dompet Keluarga</h1>
      </header>

      {colorGroups.map((group) => (
        <Section key={group.title} title={`Warna · ${group.title}`}>
          <div className="grid grid-cols-2 gap-gutter-md sm:grid-cols-4">
            {group.swatches.map((s) => (
              <div key={s.name} className="flex flex-col gap-gutter-xs">
                <div className={`h-14 rounded-md border border-light-outline-variant ${s.className}`} />
                <span className="font-label text-label-sm text-light-on-surface-variant">{s.name}</span>
              </div>
            ))}
          </div>
        </Section>
      ))}

      <Section title="Tipografi (Inter)">
        <div className="flex flex-col gap-gutter-sm">
          {typeScale.map((t) => (
            <p key={t.name} className={t.className}>
              {t.name} — Sisa bulan ini <span className="tabular-nums">Rp10.700.000</span>
            </p>
          ))}
        </div>
      </Section>

      <Section title="Uang & tanggal">
        <ul className="grid gap-gutter-sm font-body text-body-md tabular-nums sm:grid-cols-2">
          <li className="text-income">{formatRupiah(8_500_000, { sign: "income" })}</li>
          <li className="text-expense">{formatRupiah(45_000, { sign: "expense" })}</li>
          <li className="text-transfer">{formatRupiah(500_000, { sign: "transfer" })}</li>
          <li>{formatRupiahCompact(18_500_000)}</li>
          <li className="text-income">{formatPercent(4.5, { sign: true })}</li>
          <li>{formatTanggal(new Date("2026-12-14T05:00:00Z"))}</li>
        </ul>
      </Section>

      <Section title="Radius, bayangan, ikon">
        <div className="flex flex-wrap gap-gutter-md">
          {radii.map((r) => (
            <div
              key={r.name}
              className={`flex h-16 w-32 items-center justify-center bg-brand-teal-soft font-label text-label-sm text-light-on-primary-container ${r.className}`}
            >
              {r.name}
            </div>
          ))}
        </div>
        <div className="mt-gutter-lg flex flex-wrap items-center gap-gutter-md">
          {categoryIcons.map((c) => (
            <span key={c.icon} className={`flex size-11 items-center justify-center rounded-md ${c.className}`}>
              <Icon name={c.icon} className="text-title-lg" />
            </span>
          ))}
          <button
            type="button"
            aria-label="Tambah transaksi"
            className="flex size-14 items-center justify-center rounded-full bg-brand-teal text-white shadow-fab transition-transform duration-state-change ease-state-change active:scale-95"
          >
            <Icon name="add" className="text-headline-lg" />
          </button>
          <Button>Simpan Transaksi</Button>
          <Button variant="secondary">Batal</Button>
          <Button variant="outline">Lihat semua</Button>
        </div>
      </Section>
    </main>
  );
}
