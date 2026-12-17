import type { Enums } from "@/lib/database.types";

export type WalletType = Enums<"wallet_type">;

export const WALLET_TYPES: WalletType[] = ["cash", "bank", "ewallet", "savings", "investment"];

/** Label, ikon (Material Symbols), dan warna per tipe dompet (desain Beranda). */
export const WALLET_TYPE_META: Record<WalletType, { label: string; icon: string; tone: string }> = {
  cash: { label: "Tunai", icon: "payments", tone: "bg-cat-health-bg text-cat-health-fg" },
  bank: { label: "Bank", icon: "account_balance", tone: "bg-transfer-container text-transfer" },
  ewallet: { label: "E-Wallet", icon: "account_balance_wallet", tone: "bg-cat-transport-bg text-cat-transport-fg" },
  savings: { label: "Tabungan", icon: "account_balance_wallet", tone: "bg-cat-edu-bg text-cat-edu-fg" },
  investment: { label: "Investasi", icon: "trending_up", tone: "bg-brand-teal-soft text-light-primary" },
};

export type WalletWithBalance = {
  id: string;
  name: string;
  type: WalletType;
  openingBalance: number;
  balance: number;
  isArchived: boolean;
  /** Hanya dompet investasi: `balance` = cash + value (PRD §7). */
  investment?: { cash: number; value: number };
};

/** Total saldo dompet yang tidak diarsipkan (kekayaan bersih Tahap 1, PRD §7). */
export function totalActiveBalance(wallets: Pick<WalletWithBalance, "balance" | "isArchived">[]) {
  return wallets.reduce((sum, w) => (w.isArchived ? sum : sum + w.balance), 0);
}
