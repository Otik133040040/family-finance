"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";

import {
  addMonths,
  currentMonthKey,
  monthDiff,
  monthStartDate,
  type MonthKey,
} from "@/lib/dates";
import {
  dbErrorMessage,
  fail,
  fromZodError,
  ok,
  type ActionResult,
} from "@/lib/errors";
import { getSession, isOwner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import {
  allocationSchema,
  budgetMonthSchema,
  saveBudgetsSchema,
} from "./schemas/budget";

const NOT_SIGNED_IN = "Sesi sudah berakhir. Silakan masuk lagi";
const TOO_FAR = "Anggaran hanya bisa disiapkan sampai bulan depan";

/** family_id selalu dari sesi; RLS dan trigger database tetap pengaman utama. */
async function memberContext() {
  await connection();
  const session = await getSession();
  if (!session?.family) return null;
  return {
    session,
    supabase: await createClient(),
    familyId: session.family.id,
  };
}

const tooFar = (month: MonthKey) =>
  monthDiff(addMonths(currentMonthKey(), 1), month) > 0;

function done<T>(data: T): ActionResult<T> {
  revalidatePath("/", "layout");
  return ok(data);
}

/** Kosong atau Rp0 = hapus anggaran kategori itu di bulan tersebut. */
export async function saveBudgets(input: unknown): Promise<ActionResult<null>> {
  const parsed = saveBudgetsSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const { month, items } = parsed.data;
  if (tooFar(month)) return fail(TOO_FAR);

  const date = monthStartDate(month);
  const filled = items.flatMap((i) =>
    i.amount
      ? [
          {
            family_id: ctx.familyId,
            category_id: i.categoryId,
            month: date,
            amount: i.amount,
          },
        ]
      : [],
  );
  const cleared = items.filter((i) => !i.amount).map((i) => i.categoryId);

  if (filled.length) {
    const { error } = await ctx.supabase
      .from("budgets")
      .upsert(filled, { onConflict: "category_id,month" });
    if (error) return fail(dbErrorMessage(error));
  }
  if (cleared.length) {
    const { error } = await ctx.supabase
      .from("budgets")
      .delete()
      .eq("month", date)
      .in("category_id", cleared);
    if (error) return fail(dbErrorMessage(error));
  }
  return done(null);
}

/** Hanya mengisi kategori yang belum punya anggaran di bulan tujuan (PRD §7.1). */
export async function copyBudgetsFromPreviousMonth(
  input: unknown,
): Promise<ActionResult<number>> {
  const parsed = budgetMonthSchema.safeParse(input);
  if (!parsed.success) return fail("Bulan tidak valid");
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const month = parsed.data;
  if (tooFar(month)) return fail(TOO_FAR);

  const { data: previous, error: readError } = await ctx.supabase
    .from("budgets")
    .select("category_id, amount, category:categories(is_archived)")
    .eq("month", monthStartDate(addMonths(month, -1)))
    .gt("amount", 0);
  if (readError) return fail(dbErrorMessage(readError));
  if (!previous.length) return fail("Bulan lalu belum ada anggaran");

  const rows = previous
    .filter((b) => !b.category?.is_archived)
    .map((b) => ({
      family_id: ctx.familyId,
      category_id: b.category_id,
      month: monthStartDate(month),
      amount: b.amount,
    }));
  if (!rows.length) return done(0);

  const { data, error } = await ctx.supabase
    .from("budgets")
    .upsert(rows, { onConflict: "category_id,month", ignoreDuplicates: true })
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  return done(data.length);
}

export async function updateAllocation(
  input: unknown,
): Promise<ActionResult<null>> {
  const parsed = allocationSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  if (!isOwner(ctx.session))
    return fail("Hanya pemilik keluarga yang bisa mengubah alokasi");

  const { data, error } = await ctx.supabase
    .from("families")
    .update({ allocation: parsed.data })
    .eq("id", ctx.familyId)
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done(null) : fail("Keluarga tidak ditemukan");
}
