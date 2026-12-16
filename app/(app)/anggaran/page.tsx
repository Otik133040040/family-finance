import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Anggaran" };

export default function Page() {
  return <ComingSoon title="Anggaran" icon="pie_chart" description="Anggaran per kategori dan alokasi gaji." />;
}
