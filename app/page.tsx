import { Icon } from "@/components/ui/icon";

// Placeholder sampai Beranda dibuat (task 6 & 11).
export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-gutter-md px-page-margin text-center">
      <span className="flex size-16 items-center justify-center rounded-lg bg-brand-teal-soft">
        <Icon name="account_balance_wallet" filled className="text-display-lg text-brand-teal" />
      </span>
      <h1 className="font-headline text-headline-lg text-light-on-surface">Dompet Keluarga</h1>
      <p className="max-w-sm font-body text-body-md text-light-on-surface-variant">
        Catat pemasukan, pengeluaran, dan anggaran keluarga di satu tempat. Sedang dibangun.
      </p>
    </main>
  );
}
