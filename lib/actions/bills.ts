"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { z } from "zod";

import { nextDueDate, type Recurrence } from "@/lib/calc/bills";
import { resolveOccurredAt } from "@/lib/dates";
import { dbErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { getSession } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { billSchema, payBillSchema, type BillInput } from "./schemas/bill";

const NOT_SIGNED_IN = "Sesi sudah berakhir. Silakan masuk lagi";
const NOT_FOUND = "Tagihan tidak ditemukan";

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

/** Ikon tagihan mengikuti ikon kategorinya. */
async function columnsFrom(supabase: Awaited<ReturnType<typeof createClient>>, value: BillInput) {
  const { data } = await supabase.from("categories").select("icon").eq("id", value.categoryId).maybeSingle();
  return {
    name: value.name,
    icon: data?.icon ?? "receipt",
    category_id: value.categoryId,
    wallet_id: value.walletId,
    amount: value.amount,
    recurrence: value.recurrence,
    next_due_date: value.nextDueDate,
  };
}

const dayOf = (date: string) => Number(date.slice(8, 10));

export async function createBill(input: unknown): Promise<ActionResult> {
  const parsed = billSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { error } = await ctx.supabase.from("bills").insert({
    ...(await columnsFrom(ctx.supabase, parsed.data)),
    family_id: ctx.familyId,
    due_day: dayOf(parsed.data.nextDueDate),
  });
  return error ? fail(dbErrorMessage(error)) : done();
}

export async function updateBill(id: unknown, input: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const parsed = billSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data: old } = await ctx.supabase
    .from("bills")
    .select("next_due_date, due_day")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (!old) return fail(NOT_FOUND);

  // Tanggal tidak diubah → due_day asli dipertahankan (mis. 31 yang sedang jatuh di 28 Feb).
  const { error } = await ctx.supabase
    .from("bills")
    .update({
      ...(await columnsFrom(ctx.supabase, parsed.data)),
      due_day: old.next_due_date === parsed.data.nextDueDate ? old.due_day : dayOf(parsed.data.nextDueDate),
    })
    .eq("id", parsedId.data);
  return error ? fail(dbErrorMessage(error)) : done();
}

export async function setBillActive(id: unknown, active: unknown): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), active: z.boolean() }).safeParse({ id, active });
  if (!parsed.success) return fail(NOT_FOUND);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data, error } = await ctx.supabase
    .from("bills")
    .update({ is_active: parsed.data.active })
    .eq("id", parsed.data.id)
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

export async function deleteBill(id: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data, error } = await ctx.supabase.from("bills").delete().eq("id", parsedId.data).select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

/** Catat pengeluaran + majukan jatuh tempo, atomik lewat RPC pay_bill. */
export async function payBill(input: unknown): Promise<ActionResult> {
  const parsed = payBillSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const value = parsed.data;

  const { data: bill } = await ctx.supabase
    .from("bills")
    .select("due_day, recurrence")
    .eq("id", value.billId)
    .maybeSingle();
  if (!bill) return fail(NOT_FOUND);

  const next = nextDueDate(value.dueDate, bill.due_day, bill.recurrence as Recurrence);
  const { error } = await ctx.supabase.rpc("pay_bill", {
    p_bill_id: value.billId,
    p_due: value.dueDate,
    // null = sekali bayar; tipe hasil generate tidak mengenal argumen nullable.
    p_next: next as string,
    p_amount: value.amount,
    p_wallet_id: value.walletId,
    p_category_id: value.categoryId,
    p_member_id: value.memberId,
    p_occurred_at: resolveOccurredAt(value.date).toISOString(),
  });
  return error ? fail(dbErrorMessage(error)) : done();
}
