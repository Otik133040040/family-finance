import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { WalletManager } from "@/components/wallets/wallet-manager";
import { isOwner, requireMember } from "@/lib/queries/session";
import { getWallets } from "@/lib/queries/wallets";

export const metadata: Metadata = { title: "Dompet" };

export default async function WalletsPage() {
  const [session, wallets] = await Promise.all([requireMember(), getWallets()]);
  return (
    <>
      <PageHeader title="Dompet" description="Tunai, rekening, e-wallet, tabungan, dan investasi keluarga." />
      <WalletManager wallets={wallets} canManage={isOwner(session)} />
    </>
  );
}
