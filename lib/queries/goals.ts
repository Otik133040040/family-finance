import "server-only";

import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { requireMember } from "./session";

export type Contribution = { id: string; amount: number; date: string; memberId: string | null };

export type Goal = {
  id: string;
  name: string;
  icon: string;
  targetAmount: number;
  targetDate: string;
  walletId: string | null;
  completed: boolean;
  saved: number;
  contributions: Contribution[];
};

/** Semua target keluarga, urut tanggal target terdekat. */
export async function getGoals(): Promise<Goal[]> {
  await connection();
  await requireMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("savings_goals")
    .select("*, contributions:goal_contributions(id, amount, contributed_on, member_id, created_at)")
    .order("target_date")
    .order("name");
  if (error) throw new Error("Gagal memuat target");

  return data.map((g) => ({
    id: g.id,
    name: g.name,
    icon: g.icon,
    targetAmount: g.target_amount,
    targetDate: g.target_date,
    walletId: g.wallet_id,
    completed: g.completed_at !== null,
    saved: g.contributions.reduce((sum, c) => sum + c.amount, 0),
    contributions: g.contributions
      .sort((a, b) => b.contributed_on.localeCompare(a.contributed_on) || b.created_at.localeCompare(a.created_at))
      .map((c) => ({ id: c.id, amount: c.amount, date: c.contributed_on, memberId: c.member_id })),
  }));
}
