import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Utang & Piutang" };

export default function Page() {
  return <ComingSoon title="Utang & Piutang" icon="swap_horizontal_circle" description="Catat utang, piutang, dan cicilannya." />;
}
