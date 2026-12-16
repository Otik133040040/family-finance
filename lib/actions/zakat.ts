"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { z } from "zod";

import { resolveOccurredAt } from "@/lib/dates";
import { dbErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { getSession } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { zakatRecordSchema, zakatSettingsSchema } from "./schemas/zakat";

const NOT_SIGNED_IN = "Sesi sudah berakhir. Silakan masuk lagi";
const NOT_FOUND = "Catatan tidak ditemukan atau Anda tidak berhak menghapusnya";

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

export async function recordZakat(input: unknown): Promise<ActionResult> {
  const parsed = zakatRecordSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const v = parsed.data;

  const { error } = await ctx.supabase.rpc("record_zakat", {
    p_kind: v.kind,
    p_amount: v.amount,
    p_date: v.date,
    // null = tanpa penerima/dompet; tipe hasil generate tidak mengenal argumen nullable.
    p_recipient: (v.recipient || null) as string,
    p_wallet_id: v.walletId as string,
    p_category_id: v.categoryId as string,
    p_member_id: v.memberId,
    p_occurred_at: resolveOccurredAt(v.date).toISOString(),
  });
  return error ? fail(dbErrorMessage(error)) : done();
}

/** Catatan yang punya transaksi dihapus lewat transaksinya (RLS: pembuat atau pemilik). */
export async function deleteZakatRecord(id: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data: record } = await ctx.supabase
    .from("zakat_records")
    .select("transaction_id")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (!record) return fail(NOT_FOUND);

  const { data, error } = await ctx.supabase
    .from(record.transaction_id ? "transactions" : "zakat_records")
    .delete()
    .eq("id", record.transaction_id ?? parsedId.data)
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

export async function saveZakatSettings(input: unknown): Promise<ActionResult> {
  const parsed = zakatSettingsSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { error } = await ctx.supabase.from("zakat_settings").upsert({
    family_id: ctx.familyId,
    gold_price: parsed.data.goldPrice,
    fitrah_per_person: parsed.data.fitrahPerPerson,
    updated_at: new Date().toISOString(),
  });
  return error ? fail(dbErrorMessage(error)) : done();
}
