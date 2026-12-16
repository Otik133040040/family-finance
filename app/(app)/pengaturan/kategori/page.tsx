import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Kategori" };

export default function Page() {
  return <ComingSoon title="Kategori" icon="category" description="Kelola kategori pemasukan dan pengeluaran." />;
}
