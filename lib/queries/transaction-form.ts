import "server-only";

import { connection } from "next/server";

import { sortByUsage } from "@/lib/categories";
import { todayWIB } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { getFamilyMembers } from "./members";
import { requireMember } from "./session";
import { getWallets } from "./wallets";

export type FormCategory = { id: string; name: string; kind: "expense" | "income"; icon: string; color: string | null };

export type TransactionFormData = Awaited<ReturnType<typeof getTransactionFormData>>;

/**
 * Data form transaksi: hanya dompet & kategori aktif. Saat mengubah, `keep` menyertakan
 * dompet/kategori terarsip yang sedang dipakai transaksi itu (PRD §7.1).
 */
export async function getTransactionFormData(keep: (string | null)[] = []) {
  await connection();
  const { member, family } = await requireMember();
  const supabase = await createClient();
  const [wallets, members, categories, recent] = await Promise.all([
    getWallets(),
    getFamilyMembers(),
    supabase.from("categories").select("id, name, kind, icon, color, is_archived").order("sort_order"),
    supabase.from("transactions").select("category_id").order("created_at", { ascending: false }).limit(200),
  ]);
  if (categories.error || recent.error) throw new Error("Gagal memuat kategori");

  return {
    familyId: family.id,
    memberId: member.id,
    today: todayWIB(),
    wallets: wallets.filter((w) => !w.isArchived || keep.includes(w.id)).map(({ id, name, balance, investment }) => ({ id, name, balance: investment?.cash ?? balance })),
    members: members.map(({ id, display_name }) => ({ id, name: display_name })),
    categories: sortByUsage(
      categories.data
        .filter((c) => !c.is_archived || keep.includes(c.id))
        .map(({ id, name, kind, icon, color }): FormCategory => ({ id, name, kind, color, icon: icon ?? "category" })),
      recent.data.map((t) => t.category_id),
    ),
  };
}
