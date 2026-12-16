"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { dateKeyOf, resolveOccurredAt } from "@/lib/dates";
import { dbErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { getSession } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { isOwnReceiptPath, transactionSchema } from "./schemas/transaction";

const NOT_ALLOWED = "Transaksi tidak ditemukan atau Anda tidak berhak mengubahnya";

/** Validasi + sesi. family_id selalu dari sesi, tidak pernah dari input. */
async function prepare(input: unknown) {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) return { failure: fromZodError(parsed.error) };
  const value = parsed.data;

  const session = await getSession();
  if (!session?.family) return { failure: fail("Sesi sudah berakhir. Silakan masuk lagi") };
  const familyId = session.family.id;

  if (value.receiptPath && !isOwnReceiptPath(value.receiptPath, familyId)) {
    return { failure: fail("Foto struk tidak valid") };
  }

  // Kepemilikan dompet/kategori/anggota, arsip, dan jenis kategori dijaga trigger database.
  const columns = {
    type: value.type,
    amount: value.amount,
    wallet_id: value.walletId,
    to_wallet_id: value.type === "transfer" ? value.toWalletId : null,
    category_id: value.type === "transfer" ? null : value.categoryId,
    member_id: value.memberId,
    note: value.note || null,
    receipt_path: value.receiptPath,
  };
  return { value, columns, familyId, supabase: await createClient() };
}

export async function createTransaction(input: unknown): Promise<ActionResult> {
  const ctx = await prepare(input);
  if ("failure" in ctx) return ctx.failure!;

  const { error } = await ctx.supabase.from("transactions").insert({
    ...ctx.columns,
    family_id: ctx.familyId,
    occurred_at: resolveOccurredAt(ctx.value.date).toISOString(),
  });
  if (error) return fail(dbErrorMessage(error));

  revalidatePath("/", "layout");
  return ok();
}

export async function updateTransaction(id: unknown, input: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_ALLOWED);
  const ctx = await prepare(input);
  if ("failure" in ctx) return ctx.failure!;

  const { data: old } = await ctx.supabase
    .from("transactions")
    .select("occurred_at, receipt_path")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (!old) return fail(NOT_ALLOWED);

  // Tanggal tidak diubah → jam asli dipertahankan.
  const occurredAt =
    dateKeyOf(old.occurred_at) === ctx.value.date
      ? old.occurred_at
      : resolveOccurredAt(ctx.value.date).toISOString();

  // RLS: hanya pembuat atau pemilik; selain itu 0 baris.
  const { data, error } = await ctx.supabase
    .from("transactions")
    .update({ ...ctx.columns, occurred_at: occurredAt })
    .eq("id", parsedId.data)
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  if (!data.length) return fail(NOT_ALLOWED);

  if (old.receipt_path && old.receipt_path !== ctx.columns.receipt_path) {
    await ctx.supabase.storage.from("receipts").remove([old.receipt_path]);
  }
  revalidatePath("/", "layout");
  return ok();
}

export async function deleteTransaction(id: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_ALLOWED);
  const session = await getSession();
  if (!session?.family) return fail("Sesi sudah berakhir. Silakan masuk lagi");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", parsedId.data)
    .select("receipt_path");
  if (error) return fail(dbErrorMessage(error));
  if (!data.length) return fail(NOT_ALLOWED);

  const path = data[0].receipt_path;
  if (path) await supabase.storage.from("receipts").remove([path]);
  revalidatePath("/", "layout");
  return ok();
}
