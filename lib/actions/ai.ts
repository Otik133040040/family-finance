"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";

import { decryptSecret, encryptSecret, keyHint, parseSecret } from "@/lib/ai/crypto";
import { classifyThrown, friendlyAiMessage } from "@/lib/ai/errors";
import { TIER_META, pickModel, type AiProvider, type AiTier } from "@/lib/ai/models";
import { listModels } from "@/lib/ai/providers";
import { aiSettingsSchema } from "@/lib/ai/schemas";
import { dbErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { getSession, isOwner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";

const NOT_SIGNED_IN = "Sesi sudah berakhir. Silakan masuk lagi";
const OWNER_ONLY = "Hanya pemilik keluarga yang bisa mengatur AI";
const SERVER_NOT_READY = "Fitur AI belum siap di server ini. Hubungi pengelola aplikasi.";

/** family_id dari sesi, bukan dari input; RLS dan hak kolom tetap pengaman utama. */
async function ownerContext(): Promise<
  { error: string; familyId?: undefined; supabase?: undefined } | { error?: undefined; familyId: string; supabase: Awaited<ReturnType<typeof createClient>> }
> {
  await connection();
  const session = await getSession();
  if (!session?.family || !session.member) return { error: NOT_SIGNED_IN };
  if (!isOwner(session)) return { error: OWNER_ONLY };
  return { familyId: session.family.id, supabase: await createClient() };
}

/** Uji kunci sekaligus pilih model terbaru untuk tingkat yang diminta. */
async function resolveModel(provider: AiProvider, tier: AiTier, apiKey: string): Promise<ActionResult<{ modelId: string }>> {
  try {
    const models = await listModels(provider, apiKey);
    const modelId = pickModel(provider, tier, models);
    if (!modelId) {
      return fail(`Kunci diterima, tetapi tidak ada model "${TIER_META[tier].label}" yang tersedia untuk kunci ini. Coba tingkat lain.`);
    }
    return ok({ modelId });
  } catch (error) {
    return fail(friendlyAiMessage(classifyThrown(error), "owner"));
  }
}

export async function saveAiSettings(input: unknown): Promise<ActionResult<{ modelId: string }>> {
  const parsed = aiSettingsSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await ownerContext();
  if (ctx.error !== undefined) return fail(ctx.error);
  const secret = parseSecret(process.env.AI_KEY_ENCRYPTION_SECRET);
  if (!secret) return fail(SERVER_NOT_READY);
  const { provider, tier, dailyLimit } = parsed.data;

  const { data: existing, error: readError } = await ctx.supabase.from("family_ai_settings").select("provider").maybeSingle();
  if (readError) return fail(dbErrorMessage(readError));

  // Kunci baru dari form, atau kunci tersimpan (hanya bila penyedianya tidak berganti).
  let apiKey = parsed.data.apiKey;
  if (!apiKey) {
    if (!existing || existing.provider !== provider) {
      return fail("Isi kunci API untuk penyedia ini", { apiKey: ["Isi kunci API untuk penyedia ini"] });
    }
    const stored = await ctx.supabase.rpc("ai_get_key");
    if (stored.error || !stored.data?.[0]) return fail(dbErrorMessage(stored.error));
    try {
      apiKey = decryptSecret(stored.data[0].encrypted_key, secret);
    } catch {
      return fail("Kunci tersimpan tidak bisa dibuka lagi. Isi kunci API sekali lagi.", { apiKey: ["Isi kunci API sekali lagi"] });
    }
  }

  const resolved = await resolveModel(provider, tier, apiKey);
  if (!resolved.ok) return fail(resolved.error, parsed.data.apiKey ? { apiKey: [resolved.error] } : undefined);
  const { modelId } = resolved.data;

  const common = { provider, model_tier: tier, model_id: modelId, daily_limit: dailyLimit };
  const fresh = parsed.data.apiKey ? { encrypted_key: encryptSecret(apiKey, secret), key_hint: keyHint(apiKey) } : {};

  if (existing) {
    const { error } = await ctx.supabase
      .from("family_ai_settings")
      .update({ ...common, ...fresh, updated_at: new Date().toISOString() })
      .eq("family_id", ctx.familyId);
    if (error) return fail(dbErrorMessage(error));
  } else {
    const { error } = await ctx.supabase.from("family_ai_settings").insert({
      family_id: ctx.familyId,
      ...common,
      encrypted_key: encryptSecret(apiKey, secret),
      key_hint: keyHint(apiKey),
    });
    if (error) return fail(dbErrorMessage(error));
  }

  revalidatePath("/pengaturan/ai");
  return ok({ modelId });
}

export async function deleteAiSettings(): Promise<ActionResult> {
  const ctx = await ownerContext();
  if (ctx.error !== undefined) return fail(ctx.error);
  const { error } = await ctx.supabase.from("family_ai_settings").delete().eq("family_id", ctx.familyId);
  if (error) return fail(dbErrorMessage(error));
  revalidatePath("/pengaturan/ai");
  return ok();
}

