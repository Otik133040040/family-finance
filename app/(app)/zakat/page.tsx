import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Zakat & Sedekah" };

export default function Page() {
  return <ComingSoon title="Zakat & Sedekah" icon="volunteer_activism" description="Hitung zakat dan catat sedekah keluarga." />;
}
