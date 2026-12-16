import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Target Tabungan" };

export default function Page() {
  return <ComingSoon title="Target Tabungan" icon="savings" description="Buat target bersama dan lihat saran nabung tiap bulan." />;
}
