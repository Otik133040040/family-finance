import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Tambah Transaksi" };

export default function Page() {
  return <ComingSoon title="Tambah Transaksi" icon="add_circle" description="Form catat pemasukan, pengeluaran, dan transfer." />;
}
