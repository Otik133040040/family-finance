import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Impor & Backup" };

export default function Page() {
  return <ComingSoon title="Impor & Backup" icon="cloud_upload" description="Impor transaksi dari CSV dan cadangkan data keluarga." />;
}
