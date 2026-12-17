import { connection } from "next/server";

import { decryptSecret, parseSecret } from "@/lib/ai/crypto";
import { classifyThrown, friendlyAiMessage, needsSettings, type AiErrorKind } from "@/lib/ai/errors";
import type { AiProvider } from "@/lib/ai/models";
import { systemPrompt } from "@/lib/ai/prompt";
import { askAi } from "@/lib/ai/providers";
import { askSchema } from "@/lib/ai/schemas";
import { buildTools } from "@/lib/ai/tools";
import { currentMonthKey, todayWIB } from "@/lib/dates";
import { getAiStatus } from "@/lib/queries/ai";
import { getSession, isOwner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";

/** Tanya jawab bisa memakai beberapa putaran alat; Vercel Hobby mengizinkan maksimal 60 detik. */
export const maxDuration = 60;

const headers = { "Cache-Control": "private, no-store" };
const reply = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers });

type Failure = AiErrorKind | "auth" | "input" | "not_configured" | "limit" | "server";

/** Status AI untuk panel Tanya AI: aktif atau belum, dan pemakaian hari ini. Tanpa rahasia apa pun. */
export async function GET() {
  const session = await getSession();
  if (!session?.family) return reply({ ok: false, kind: "auth" satisfies Failure, error: "Sesi sudah berakhir. Silakan masuk lagi" }, 401);
  const { isOwner: owner, enabled, serverReady, dailyLimit, usedToday } = await getAiStatus();
  return reply({ ok: true, isOwner: owner, enabled: enabled && serverReady, dailyLimit, usedToday });
}

export async function POST(request: Request) {
  await connection();
  const session = await getSession();
  if (!session?.family || !session.member) {
    return reply({ ok: false, kind: "auth" satisfies Failure, error: "Sesi sudah berakhir. Silakan masuk lagi" }, 401);
  }
  const owner = isOwner(session);
  const audience = owner ? "owner" : "member";

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    payload = null;
  }
  const parsed = askSchema.safeParse(payload);
  if (!parsed.success) {
    return reply({ ok: false, kind: "input" satisfies Failure, error: parsed.error.issues[0]?.message ?? "Pertanyaan tidak valid" }, 400);
  }

  const secret = parseSecret(process.env.AI_KEY_ENCRYPTION_SECRET);
  if (!secret) {
    return reply({ ok: false, kind: "server" satisfies Failure, error: "Fitur AI belum siap di server ini. Hubungi pengelola aplikasi." }, 503);
  }

  // Cek batas harian dan catat pemakaian sekaligus; kunci terenkripsi hanya keluar dari fungsi ini.
  const supabase = await createClient();
  const turn = await supabase.rpc("ai_take_turn");
  if (turn.error) return reply({ ok: false, kind: "server" satisfies Failure, error: "Terjadi masalah saat bertanya ke AI. Coba lagi nanti." }, 500);
  const row = turn.data?.[0];
  if (!row) {
    return reply({
      ok: false,
      kind: "not_configured" satisfies Failure,
      error: owner ? "AI belum diaktifkan. Isi kunci di Pengaturan → AI." : "AI belum diaktifkan. Minta pemilik keluarga mengaktifkannya di Pengaturan → AI.",
      settings: owner,
    });
  }
  if (!row.allowed) {
    return reply({
      ok: false,
      kind: "limit" satisfies Failure,
      error: `Batas ${row.daily_limit} pertanyaan hari ini sudah tercapai. Coba lagi besok${owner ? " atau naikkan batasnya di Pengaturan → AI." : ", atau minta pemilik keluarga menaikkan batasnya."}`,
      settings: owner,
    });
  }

  try {
    const answer = await askAi({
      provider: row.provider as AiProvider,
      apiKey: decryptSecret(row.encrypted_key, secret),
      model: row.model_id,
      system: systemPrompt(todayWIB(), currentMonthKey()),
      messages: parsed.data.messages,
      tools: buildTools(),
    });
    return reply({ ok: true, answer, usedToday: row.used_today, dailyLimit: row.daily_limit });
  } catch (error) {
    // Kunci yang tak bisa dibuka (rahasia server diganti) diperlakukan seperti kunci salah.
    const kind = error instanceof Error && error.message.startsWith("Format kunci") ? "bad_key" : classifyThrown(error);
    return reply({ ok: false, kind, error: friendlyAiMessage(kind, audience), settings: owner && needsSettings(kind) });
  }
}
