"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { z } from "zod";

import { resolveOccurredAt, todayWIB } from "@/lib/dates";
import { dbErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { getSession } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { canSyncGold, goldSourceText, goldValue } from "@/lib/calc/gold";
import { getGoldPrices } from "@/lib/queries/gold";
import { goldSyncSchema, holdingSchema, newHoldingSchema, tradeSchema, valueSchema } from "./schemas/investment";

const NOT_SIGNED_IN = "Sesi sudah berakhir. Silakan masuk lagi";
const NOT_FOUND = "Aset investasi tidak ditemukan";

/** family_id selalu dari sesi (di fungsi database); RLS tetap pengaman utama. */
async function memberContext() {
  await connection();
  const session = await getSession();
  if (!session?.family) return null;
  return { supabase: await createClient(), memberId: session.member!.id };
}

function done(): ActionResult {
  revalidatePath("/", "layout");
  return ok();
}

export async function addHolding(input: unknown): Promise<ActionResult> {
  const parsed = newHoldingSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const v = parsed.data;

  const { error } = await ctx.supabase.rpc("add_holding", {
    p_wallet_id: v.walletId,
    p_name: v.name,
    p_asset_type: v.assetType,
    p_unit_label: v.unitLabel,
    p_quantity: v.quantity,
    p_cost: v.cost,
    p_value: v.value,
    p_date: todayWIB(),
  });
  return error ? fail(dbErrorMessage(error)) : done();
}

export async function updateHolding(id: unknown, input: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const parsed = holdingSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data, error } = await ctx.supabase
    .from("investment_holdings")
    .update({ name: parsed.data.name, asset_type: parsed.data.assetType, unit_label: parsed.data.unitLabel })
    .eq("id", parsedId.data)
    .select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

export async function deleteHolding(id: unknown): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return fail(NOT_FOUND);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data, error } = await ctx.supabase.from("investment_holdings").delete().eq("id", parsedId.data).select("id");
  if (error) return fail(dbErrorMessage(error));
  return data.length ? done() : fail(NOT_FOUND);
}

export async function recordTrade(input: unknown): Promise<ActionResult> {
  const parsed = tradeSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const v = parsed.data;

  let holdingId = v.holdingId;
  if (!holdingId) {
    const product = v.product!;
    const { data, error } = await ctx.supabase.rpc("add_holding", {
      p_wallet_id: product.walletId,
      p_name: product.name,
      p_asset_type: product.assetType,
      p_unit_label: product.unitLabel,
      p_quantity: 0,
      p_cost: 0,
      p_value: 0,
      p_date: todayWIB(),
    });
    if (error) return fail(dbErrorMessage(error));
    holdingId = data;
  }

  const { error } = await ctx.supabase.rpc("record_trade", {
    p_holding_id: holdingId,
    p_kind: v.kind,
    p_amount: v.amount,
    p_quantity: v.quantity,
    p_date: v.date,
    // null = tanpa transfer; tipe hasil generate tidak mengenal argumen nullable.
    p_other_wallet: v.otherWalletId as string,
    p_member_id: ctx.memberId,
    p_occurred_at: resolveOccurredAt(v.date).toISOString(),
  });
  // Produk baru yang pembeliannya gagal tidak boleh tertinggal kosong.
  if (error && !v.holdingId) await ctx.supabase.from("investment_holdings").delete().eq("id", holdingId);
  return error ? fail(dbErrorMessage(error)) : done();
}

export async function setHoldingValue(input: unknown): Promise<ActionResult> {
  const parsed = valueSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { error } = await ctx.supabase.rpc("set_holding_value", {
    p_holding_id: parsed.data.holdingId,
    p_value: parsed.data.value,
    p_date: parsed.data.date,
  });
  return error ? fail(dbErrorMessage(error)) : done();
}

/** Nilai emas = harga beli kembali per gram hari ini × gram. Harga diambil ulang di server, bukan dari browser. */
export async function syncGoldValue(input: unknown): Promise<ActionResult<{ value: number }>> {
  const parsed = goldSyncSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await memberContext();
  if (!ctx) return fail(NOT_SIGNED_IN);

  const { data: holding } = await ctx.supabase
    .from("investment_holdings")
    .select("id, asset_type, unit_label, quantity")
    .eq("id", parsed.data.holdingId)
    .maybeSingle();
  if (!holding) return fail(NOT_FOUND);
  if (!canSyncGold({ assetType: holding.asset_type, unitLabel: holding.unit_label, quantity: holding.quantity })) {
    return fail("Sinkron harga hanya untuk emas dalam satuan gram");
  }

  const { prices } = await getGoldPrices();
  const price = prices.find((p) => p.id === parsed.data.sourceId);
  if (!price) return fail("Harga emas belum bisa diambil. Coba lagi nanti atau isi manual");

  const value = goldValue(price, holding.quantity);
  const { error } = await ctx.supabase.rpc("set_holding_value", {
    p_holding_id: holding.id,
    p_value: value,
    p_date: todayWIB(),
    p_source: goldSourceText(price),
  });
  if (error) return fail(dbErrorMessage(error));
  revalidatePath("/", "layout");
  return ok({ value });
}
