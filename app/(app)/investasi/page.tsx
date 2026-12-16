import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Investasi" };

export default function Page() {
  return <ComingSoon title="Investasi" icon="trending_up" description="Pantau reksa dana, saham, emas, dan deposito keluarga." />;
}
