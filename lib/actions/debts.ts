"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { z } from "zod";

import { resolveOccurredAt } from "@/lib/dates";
import { dbErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { getSession } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { debtDetailsSchema, debtPaymentSchema, newDebtSchema } from "./schemas/debt";

const NOT_SIGNED_IN = "Sesi sudah berakhir. Silakan masuk lagi";
const NOT_FOUND = "Catatan utang tidak ditemukan";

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

export async function createDebt(input: unknown): Promise<ActionResult> {
  const parsed = newDebtSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const v = parsed.data;

  const { error } = await ctx.supabase.from("debts").insert({
    family_id: ctx.familyId,
    direction: v.direction,
    party: v.party,
    principal: v.principal,
    debt_date: v.date,
    due_date: v.dueDate,
    note: v.note || null,
    wallet_id: v.walletId,
  });
  return error ? fail(dbErrorMessage(error)) : done();
}

export async function updateDebt(id: unknown, input: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const parsed = debtDetailsSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data, error } = await ctx.supabase
    .from("debts")
    .update({ party: parsed.data.party, due_date: parsed.data.dueDate, note: parsed.data.note || null })
    .eq("id", parsedId.data)
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

async function remove(table: "debts" | "debt_payments", id: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data, error } = await ctx.supabase.from(table).delete().eq("id", parsedId.data).select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

export async function deleteDebt(id: unknown): Promise<ActionResult> {
  return remove("debts", id);
}

export async function deleteDebtPayment(id: unknown): Promise<ActionResult> {
  return remove("debt_payments", id);
}

export async function payDebt(input: unknown): Promise<ActionResult> {
  const parsed = debtPaymentSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const v = parsed.data;

  const { error } = await ctx.supabase.rpc("pay_debt", {
    p_debt_id: v.debtId,
    p_amount: v.amount,
    p_date: v.date,
    // null = tanpa dompet/kategori; tipe hasil generate tidak mengenal argumen nullable.
    p_wallet_id: v.walletId as string,
    p_category_id: v.categoryId as string,
    p_member_id: v.memberId,
    p_occurred_at: resolveOccurredAt(v.date).toISOString(),
  });
  return error ? fail(dbErrorMessage(error)) : done();
}
