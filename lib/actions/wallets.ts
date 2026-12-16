"use server";

import { revalidatePath } from "next/cache";

import { dbErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { getSession, isOwner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { WALLET_TYPE_META } from "@/lib/wallets";
import { updateWalletSchema, walletIdSchema, walletSchema } from "./schemas/wallet";

const OWNER_ONLY = "Hanya pemilik keluarga yang bisa mengelola dompet";
const NOT_FOUND = "Dompet tidak ditemukan";

/** RLS tetap pengaman utama; ini hanya memberi pesan yang jelas. family_id selalu dari sesi. */
async function ownerContext() {
  const session = await getSession();
  if (!session?.family || !isOwner(session)) return null;
  return { supabase: await createClient(), familyId: session.family.id };
}

function done(): ActionResult {
  revalidatePath("/", "layout");
  return ok();
}

export async function createWallet(input: unknown): Promise<ActionResult> {
  const parsed = walletSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await ownerContext();
  if (!ctx) return fail(OWNER_ONLY);

  const { name, type, openingBalance } = parsed.data;
  const { data: last } = await ctx.supabase
    .from("wallets")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await ctx.supabase.from("wallets").insert({
    family_id: ctx.familyId,
    name,
    type,
    opening_balance: openingBalance,
    icon: WALLET_TYPE_META[type].icon,
    sort_order: (last?.sort_order ?? -1) + 1,
  });
  return error ? fail(dbErrorMessage(error)) : done();
}

export async function updateWallet(input: unknown): Promise<ActionResult> {
  const parsed = updateWalletSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await ownerContext();
  if (!ctx) return fail(OWNER_ONLY);

  const { id, name, type, openingBalance } = parsed.data;
  const { data, error } = await ctx.supabase
    .from("wallets")
    .update({ name, type, opening_balance: openingBalance, icon: WALLET_TYPE_META[type].icon })
    .eq("id", id)
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

async function setArchived(id: unknown, archived: boolean): Promise<ActionResult> {
  const parsed = walletIdSchema.safeParse(id);
  if (!parsed.success) return fail(NOT_FOUND);
  const ctx = await ownerContext();
  if (!ctx) return fail(OWNER_ONLY);

  // Aturan saldo Rp0 dan dompet aktif terakhir dijaga trigger database.
  const { data, error } = await ctx.supabase
    .from("wallets")
    .update({ is_archived: archived })
    .eq("id", parsed.data)
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

export async function archiveWallet(id: unknown) {
  return setArchived(id, true);
}

export async function restoreWallet(id: unknown) {
  return setArchived(id, false);
}

export async function deleteWallet(id: unknown): Promise<ActionResult> {
  const parsed = walletIdSchema.safeParse(id);
  if (!parsed.success) return fail(NOT_FOUND);
  const ctx = await ownerContext();
  if (!ctx) return fail(OWNER_ONLY);

  // Dompet yang punya transaksi ditolak FK (on delete restrict) → pesan "Arsipkan saja".
  const { data, error } = await ctx.supabase.from("wallets").delete().eq("id", parsed.data).select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}
