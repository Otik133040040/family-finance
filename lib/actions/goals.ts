"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { z } from "zod";

import { resolveOccurredAt } from "@/lib/dates";
import { dbErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { getSession } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { contributionSchema, goalSchema } from "./schemas/goal";

const NOT_SIGNED_IN = "Sesi sudah berakhir. Silakan masuk lagi";
const NOT_FOUND = "Target tidak ditemukan";

/** family_id selalu dari sesi; RLS dan trigger database tetap pengaman utama. */
async function memberContext() {
  await connection();
  const session = await getSession();
  if (!session?.family) return null;
  return { supabase: await createClient(), familyId: session.family.id };
}

function done(): ActionResult {
  revalidatePath("/", "layout");
  return ok();
}

/** Tambah (id null) atau ubah target. */
export async function saveGoal(id: unknown, input: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().nullable().safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const columns = {
    name: parsed.data.name,
    icon: parsed.data.icon,
    target_amount: parsed.data.targetAmount,
    target_date: parsed.data.targetDate,
    wallet_id: parsed.data.walletId,
  };
  const { data, error } = parsedId.data
    ? await ctx.supabase.from("savings_goals").update(columns).eq("id", parsedId.data).select("id")
    : await ctx.supabase.from("savings_goals").insert({ ...columns, family_id: ctx.familyId }).select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

export async function setGoalCompleted(id: unknown, completed: unknown): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), completed: z.boolean() }).safeParse({ id, completed });
  if (!parsed.success) return fail(NOT_FOUND);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data, error } = await ctx.supabase
    .from("savings_goals")
    .update({ completed_at: parsed.data.completed ? new Date().toISOString() : null })
    .eq("id", parsed.data.id)
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

async function remove(table: "savings_goals" | "goal_contributions", id: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data, error } = await ctx.supabase.from(table).delete().eq("id", parsedId.data).select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

export async function deleteGoal(id: unknown): Promise<ActionResult> {
  return remove("savings_goals", id);
}

export async function deleteContribution(id: unknown): Promise<ActionResult> {
  return remove("goal_contributions", id);
}

export async function addContribution(input: unknown): Promise<ActionResult> {
  const parsed = contributionSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const v = parsed.data;

  const { error } = await ctx.supabase.rpc("add_contribution", {
    p_goal_id: v.goalId,
    p_amount: v.amount,
    p_date: v.date,
    p_member_id: v.memberId,
    // null = tanpa transfer; tipe hasil generate tidak mengenal argumen nullable.
    p_source_wallet: v.sourceWalletId as string,
    p_occurred_at: resolveOccurredAt(v.date).toISOString(),
  });
  return error ? fail(dbErrorMessage(error)) : done();
}
