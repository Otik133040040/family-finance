import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Laporan" };

export default function Page() {
  return <ComingSoon title="Laporan" icon="bar_chart" description="Laporan bulanan dan tahunan, lengkap dengan ekspor CSV." />;
}
