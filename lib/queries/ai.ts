import "server-only";

import { connection } from "next/server";

import { parseSecret } from "@/lib/ai/crypto";
import type { AiProvider, AiTier } from "@/lib/ai/models";
import { todayWIB } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { isOwner, requireMember } from "./session";

export type AiStatus = {
  isOwner: boolean;
  /** Rahasia enkripsi sudah diatur di server. */
  serverReady: boolean;
  enabled: boolean;
  provider: AiProvider | null;
  tier: AiTier | null;
  modelId: string | null;
  /** 4 karakter terakhir kunci; kunci utuh tidak pernah dikirim ke browser. */
  keyHint: string | null;
  /** null = tanpa batas. */
  dailyLimit: number | null;
  usedToday: number;
};

/** Status AI keluarga untuk halaman pengaturan dan panel Tanya AI. Hanya kolom yang tidak rahasia. */
export async function getAiStatus(): Promise<AiStatus> {
  await connection();
  const session = await requireMember();
  const supabase = await createClient();
  const [settings, usage] = await Promise.all([
    supabase.from("family_ai_settings").select("provider, model_tier, model_id, key_hint, daily_limit").maybeSingle(),
    supabase.from("ai_usage").select("id", { count: "exact", head: true }).eq("used_on", todayWIB()),
  ]);
  if (settings.error || usage.error) throw new Error("Gagal memuat pengaturan AI");

  const s = settings.data;
  return {
    isOwner: isOwner(session),
    serverReady: parseSecret(process.env.AI_KEY_ENCRYPTION_SECRET) !== null,
    enabled: s !== null,
    provider: (s?.provider as AiProvider | undefined) ?? null,
    tier: (s?.model_tier as AiTier | undefined) ?? null,
    modelId: s?.model_id ?? null,
    keyHint: s?.key_hint ?? null,
    dailyLimit: s ? s.daily_limit : null,
    usedToday: usage.count ?? 0,
  };
}
