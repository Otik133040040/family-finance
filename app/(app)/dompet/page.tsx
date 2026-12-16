import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Dompet" };

export default function Page() {
  return <ComingSoon title="Dompet" icon="account_balance_wallet" description="Kelola dompet tunai, bank, dan e-wallet." />;
}
