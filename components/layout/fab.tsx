import Link from "next/link";

import { Icon } from "@/components/ui/icon";
import { ADD_TRANSACTION_HREF } from "./nav-items";

/** Tablet (768–1023px): tombol + mengambang. */
export function Fab() {
  return (
    <Link
      href={ADD_TRANSACTION_HREF}
      aria-label="Tambah transaksi"
      className="fixed right-gutter-xl bottom-gutter-xl z-30 hidden size-14 items-center justify-center rounded-full bg-brand-teal text-light-on-primary shadow-fab transition-transform duration-state-change active:scale-95 md:flex lg:hidden"
    >
      <Icon name="add" className="text-headline-lg" />
    </Link>
  );
}
