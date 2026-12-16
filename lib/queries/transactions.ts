import "server-only";

import { z } from "zod";

import { dateKeyOf, monthRange, type MonthKey } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { ilikeValue, MAX_PAGES, PAGE_SIZE, type TransactionItem } from "@/lib/transactions";
import { isOwner, requireMember } from "./session";

export type TransactionFilters = {
  month: MonthKey;
  memberId?: string;
  walletId?: string;
  categoryId?: string;
  q?: string;
  page: number;
};

const isUuid = (v: unknown): v is string => z.uuid().safeParse(v).success;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseFilters(
  params: Record<string, string | string[] | undefined>,
  month: MonthKey,
): TransactionFilters {
  const uuid = (key: string) => {
    const v = first(params[key]);
    return isUuid(v) ? v : undefined;
  };
  const page = Number(first(params.halaman) ?? 1);
  return {
    month,
    memberId: uuid("anggota"),
    walletId: uuid("dompet"),
    categoryId: uuid("kategori"),
    q: first(params.q)?.trim().slice(0, 100) || undefined,
    page: Number.isInteger(page) ? Math.min(Math.max(page, 1), MAX_PAGES) : 1,
  };
}

const SELECT = `id, type, amount, occurred_at, note, receipt_path, created_by, wallet_id, to_wallet_id, category_id, member_id,
  wallet:wallets!transactions_wallet_id_fkey(name),
  to_wallet:wallets!transactions_to_wallet_id_fkey(name),
  category:categories(name, icon, color),
  member:members(display_name)` as const;

async function baseSelect() {
  const supabase = await createClient();
  return { supabase, query: supabase.from("transactions").select(SELECT, { count: "exact" }) };
}

type Row = NonNullable<Awaited<Awaited<ReturnType<typeof baseSelect>>["query"]>["data"]>[number];

function toItem(row: Row): TransactionItem {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount,
    occurredAt: row.occurred_at,
    note: row.note,
    walletName: row.wallet?.name ?? "—",
    toWalletName: row.to_wallet?.name ?? null,
    categoryName: row.category?.name ?? null,
    categoryIcon: row.category?.icon ?? null,
    categoryColor: row.category?.color ?? null,
    memberName: row.member?.display_name ?? null,
  };
}

export async function listTransactions(filters: TransactionFilters) {
  await requireMember();
  const { supabase, query: base } = await baseSelect();
  const { start, end } = monthRange(filters.month);
  let query = base.gte("occurred_at", start.toISOString()).lt("occurred_at", end.toISOString());

  if (filters.memberId) query = query.eq("member_id", filters.memberId);
  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.walletId) query = query.or(`wallet_id.eq.${filters.walletId},to_wallet_id.eq.${filters.walletId}`);
  if (filters.q) {
    const value = ilikeValue(filters.q);
    const { data: cats } = await supabase
      .from("categories")
      .select("id")
      .ilike("name", `%${filters.q.replace(/[\\%_]/g, "\\$&")}%`);
    const conditions = [`note.ilike.${value}`];
    if (cats?.length) conditions.push(`category_id.in.(${cats.map((c) => c.id).join(",")})`);
    query = query.or(conditions.join(","));
  }

  const { data, error, count } = await query
    .order("occurred_at", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(filters.page * PAGE_SIZE);
  if (error) throw new Error("Gagal memuat transaksi");

  return { items: data.map(toItem), hasMore: (count ?? 0) > data.length && filters.page < MAX_PAGES };
}

export type TransactionDetail = Awaited<ReturnType<typeof getTransaction>>;

/** Satu transaksi beserta URL struk (berlaku 1 jam). null bila tidak ada / milik keluarga lain. */
export async function getTransaction(id: string) {
  if (!isUuid(id)) return null;
  const session = await requireMember();
  const { supabase, query } = await baseSelect();
  const { data: row, error } = await query.eq("id", id).maybeSingle();
  if (error) throw new Error("Gagal memuat transaksi");
  if (!row) return null;

  const [signed, creator] = await Promise.all([
    row.receipt_path ? supabase.storage.from("receipts").createSignedUrl(row.receipt_path, 3600) : null,
    row.created_by
      ? supabase.from("members").select("display_name").eq("user_id", row.created_by).maybeSingle()
      : null,
  ]);

  return {
    ...toItem(row),
    receiptUrl: signed?.data?.signedUrl ?? null,
    createdByName: creator?.data?.display_name ?? null,
    canEdit: isOwner(session) || row.created_by === session.userId,
    values: {
      id: row.id,
      type: row.type,
      amount: row.amount,
      walletId: row.wallet_id,
      toWalletId: row.to_wallet_id,
      categoryId: row.category_id,
      memberId: row.member_id,
      date: dateKeyOf(row.occurred_at),
      note: row.note ?? "",
      receiptPath: row.receipt_path,
    },
  };
}

export type TransactionValues = NonNullable<TransactionDetail>["values"];

/** Pilihan filter: termasuk dompet & kategori terarsip (PRD §7.1). */
export async function getFilterOptions() {
  await requireMember();
  const supabase = await createClient();
  const [members, wallets, categories] = await Promise.all([
    supabase.from("members").select("id, display_name").order("created_at"),
    supabase.from("wallets").select("id, name, is_archived").order("sort_order"),
    supabase.from("categories").select("id, name, kind, is_archived").order("kind").order("sort_order"),
  ]);
  if (members.error || wallets.error || categories.error) throw new Error("Gagal memuat filter");
  const suffix = (archived: boolean) => (archived ? " (arsip)" : "");
  return {
    members: members.data.map((m) => ({ value: m.id, label: m.display_name })),
    wallets: wallets.data.map((w) => ({ value: w.id, label: w.name + suffix(w.is_archived) })),
    categories: categories.data.map((c) => ({
      value: c.id,
      label: `${c.name}${c.kind === "income" ? " (pemasukan)" : ""}${suffix(c.is_archived)}`,
    })),
  };
}

/** 5 transaksi terakhir sebelum `before` (Beranda). */
export async function recentTransactions(before: Date, limit = 5): Promise<TransactionItem[]> {
  const { query } = await baseSelect();
  const { data, error } = await query
    .lt("occurred_at", before.toISOString())
    .order("occurred_at", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error("Gagal memuat transaksi terbaru");
  return data.map(toItem);
}
