import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Tagihan" };

export default function Page() {
  return <ComingSoon title="Tagihan" icon="event_repeat" description="Daftar tagihan rutin dan pengingat jatuh tempo." />;
}
