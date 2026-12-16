import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Transaksi" };

export default function Page() {
  return <ComingSoon title="Transaksi" icon="receipt_long" description="Daftar dan pencarian transaksi keluarga." />;
}
