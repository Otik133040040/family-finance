"use server";

import { revalidatePath } from "next/cache";

import { resolveOccurredAt } from "@/lib/dates";
import { dbErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { getSession } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { isOwnReceiptPath, transactionSchema } from "./schemas/transaction";

export async function createTransaction(input: unknown): Promise<ActionResult> {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const value = parsed.data;

  const session = await getSession();
  if (!session?.family) return fail("Sesi sudah berakhir. Silakan masuk lagi");
  const familyId = session.family.id;

  if (value.receiptPath && !isOwnReceiptPath(value.receiptPath, familyId)) {
    return fail("Foto struk tidak valid");
  }

  // Kepemilikan dompet/kategori/anggota, arsip, dan jenis kategori dijaga trigger database.
  const supabase = await createClient();
  const { error } = await supabase.from("transactions").insert({
    family_id: familyId,
    type: value.type,
    amount: value.amount,
    wallet_id: value.walletId,
    to_wallet_id: value.type === "transfer" ? value.toWalletId : null,
    category_id: value.type === "transfer" ? null : value.categoryId,
    member_id: value.memberId,
    occurred_at: resolveOccurredAt(value.date).toISOString(),
    note: value.note || null,
    receipt_path: value.receiptPath,
  });
  if (error) return fail(dbErrorMessage(error));

  revalidatePath("/", "layout");
  return ok();
}
