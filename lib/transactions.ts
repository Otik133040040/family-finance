import { dateKeyOf, type DateKey } from "@/lib/dates";

export type TransactionKind = "expense" | "income" | "transfer";

export type TransactionItem = {
  id: string;
  type: TransactionKind;
  amount: number;
  occurredAt: string;
  note: string | null;
  walletName: string;
  toWalletName: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  memberName: string | null;
};

export const PAGE_SIZE = 50;
export const MAX_PAGES = 20;

const transferLabel = (t: TransactionItem) => `${t.walletName} → ${t.toWalletName ?? "—"}`;

/** "Keterangan": catatan; jika kosong nama kategori; transfer "BCA → GoPay" (PRD §7.1). */
export function titleOf(t: TransactionItem) {
  if (t.note) return t.note;
  return t.type === "transfer" ? transferLabel(t) : (t.categoryName ?? "—");
}

/** "Dompet · Anggota · Jam"; transfer tidak mengulang "A → B" bila sudah jadi judul. */
export function subtitleOf(t: TransactionItem, time: string) {
  const wallet = t.type === "transfer" ? (t.note ? transferLabel(t) : null) : t.walletName;
  return [wallet, t.memberName ?? "—", time].filter(Boolean).join(" · ");
}

export type DayGroup = { date: DateKey; items: TransactionItem[]; net: number; hasNet: boolean };

/** Kelompokkan per hari WIB (input sudah terurut terbaru dulu). Total harian = pemasukan − pengeluaran. */
export function groupByDay(items: TransactionItem[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const item of items) {
    const date = dateKeyOf(item.occurredAt);
    let group = groups.at(-1);
    if (group?.date !== date) groups.push((group = { date, items: [], net: 0, hasNet: false }));
    group.items.push(item);
    if (item.type !== "transfer") {
      group.net += item.type === "income" ? item.amount : -item.amount;
      group.hasNet = true;
    }
  }
  return groups;
}

/** Pengaruh sebuah transaksi pada saldo satu dompet. */
export function walletEffect(
  t: { type: TransactionKind; amount: number; walletId: string; toWalletId: string | null },
  walletId: string,
) {
  if (t.walletId === walletId) return t.type === "income" ? t.amount : -t.amount;
  if (t.type === "transfer" && t.toWalletId === walletId) return t.amount;
  return 0;
}

/** Nilai untuk filter `.or()` PostgREST: cari teks apa adanya (wildcard LIKE di-escape, lalu dikutip). */
export function ilikeValue(q: string) {
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  return `"${like.replace(/[\\"]/g, "\\$&")}"`;
}
