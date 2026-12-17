import { z } from "zod";

import { AiProviderError, classifyHttpError, classifyThrown } from "./errors";
import type { AiProvider } from "./models";

/**
 * Klien Gemini & OpenAI tanpa SDK (fetch). Kunci dikirim lewat header, tidak pernah lewat URL.
 * Alat yang dipanggil model dijalankan oleh `ToolDef.run`; maksimal MAX_ROUNDS putaran.
 */
export const MAX_ROUNDS = 4;
export const MAX_OUTPUT_TOKENS = 4000;
const TIMEOUT_MS = 50_000;
/** Batas seluruh pertanyaan, termasuk semua putaran alat. */
const TOTAL_TIMEOUT_MS = 48_000;
const RETRY_DELAY_MS = 1_500;
const MAX_TOOL_CHARS = 12_000;

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type ToolDef = {
  name: string;
  description: string;
  /** Skema parameter (subset JSON Schema yang dipahami kedua penyedia). */
  parameters: Record<string, unknown>;
  run: (args: unknown) => Promise<unknown>;
};

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

type Deps = { fetchImpl?: FetchLike; signal?: AbortSignal };

const GEMINI = "https://generativelanguage.googleapis.com/v1beta";
const OPENAI = "https://api.openai.com/v1";

/** Panggil penyedia; gangguan sesaat (500/502/503) dicoba sekali lagi. Semua kegagalan menjadi AiProviderError. */
async function call(url: string, init: RequestInit, deps: Deps): Promise<unknown> {
  try {
    return await callOnce(url, init, deps);
  } catch (error) {
    const transient = error instanceof AiProviderError && (error.status === 500 || error.status === 502 || error.status === 503);
    if (!transient || deps.signal?.aborted) throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return callOnce(url, init, deps);
  }
}

async function callOnce(url: string, init: RequestInit, { fetchImpl = fetch, signal }: Deps): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url, { ...init, signal: signal ?? AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
  } catch (error) {
    throw new AiProviderError(classifyThrown(error));
  }
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // isi bukan JSON
  }
  if (!response.ok) throw new AiProviderError(classifyHttpError(response.status, body), response.status);
  if (body === null) throw new AiProviderError("bad_response");
  return body;
}

const parse = <T extends z.ZodType>(schema: T, value: unknown): z.infer<T> => {
  const result = schema.safeParse(value);
  if (!result.success) throw new AiProviderError("bad_response");
  return result.data;
};

/** Jalankan satu alat; hasil dipotong bila terlalu panjang, kegagalan dilaporkan ke model sebagai teks. */
export async function runTool(tools: ToolDef[], name: string, args: unknown): Promise<unknown> {
  const tool = tools.find((t) => t.name === name);
  if (!tool) return { galat: "Alat tidak dikenal" };
  let result: unknown;
  try {
    result = await tool.run(args);
  } catch {
    return { galat: "Data tidak bisa diambil" };
  }
  const text = JSON.stringify(result ?? null);
  return text.length > MAX_TOOL_CHARS ? { catatan: "Hasil terlalu panjang dan dipotong", data: text.slice(0, MAX_TOOL_CHARS) } : (result ?? null);
}

const parseArgs = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
};

// ───────────── Daftar model (sekaligus menguji kunci) ─────────────

const geminiModels = z.object({
  models: z.array(z.object({ name: z.string(), supportedGenerationMethods: z.array(z.string()).optional() })).default([]),
});
const openaiModels = z.object({ data: z.array(z.object({ id: z.string() })).default([]) });

/** Id model yang bisa dipakai kunci ini. Gagal bila kunci tidak diterima. */
export async function listModels(provider: AiProvider, apiKey: string, deps: Deps = {}): Promise<string[]> {
  if (provider === "gemini") {
    const body = parse(geminiModels, await call(`${GEMINI}/models?pageSize=1000`, { headers: { "x-goog-api-key": apiKey } }, deps));
    return body.models
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => m.name.replace(/^models\//, ""));
  }
  const body = parse(openaiModels, await call(`${OPENAI}/models`, { headers: { authorization: `Bearer ${apiKey}` } }, deps));
  return body.data.map((m) => m.id);
}

// ───────────── Tanya jawab ─────────────

export type AskOptions = Deps & {
  provider: AiProvider;
  apiKey: string;
  model: string;
  system: string;
  messages: ChatMessage[];
  tools: ToolDef[];
};

export async function askAi(options: AskOptions): Promise<string> {
  // Satu batas waktu untuk seluruh pertanyaan (semua putaran alat), di bawah batas fungsi Vercel 60 detik,
  // supaya kegagalan tampil sebagai pesan ramah dan fungsi tidak diputus paksa.
  const withDeadline = { ...options, signal: options.signal ?? AbortSignal.timeout(TOTAL_TIMEOUT_MS) };
  return options.provider === "gemini" ? askGemini(withDeadline) : askOpenAI(withDeadline);
}

const geminiResponse = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({ role: z.string().optional(), parts: z.array(z.record(z.string(), z.unknown())).default([]) }).optional(),
        finishReason: z.string().optional(),
      }),
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
});
const geminiCall = z.object({ functionCall: z.object({ name: z.string(), args: z.unknown().optional() }) });
const BLOCKED_FINISH = new Set(["SAFETY", "RECITATION", "BLOCKLIST", "PROHIBITED_CONTENT", "SPII", "IMAGE_SAFETY"]);

async function askGemini({ apiKey, model, system, messages, tools, ...deps }: AskOptions): Promise<string> {
  const contents: unknown[] = messages.map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.content }] }));
  const declarations = tools.map(({ name, description, parameters }) => ({ name, description, parameters }));

  for (let round = 0; round <= MAX_ROUNDS; round++) {
    const body = parse(
      geminiResponse,
      await call(
        `${GEMINI}/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "x-goog-api-key": apiKey, "content-type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            tools: declarations.length ? [{ functionDeclarations: declarations }] : undefined,
            generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
          }),
        },
        deps,
      ),
    );

    const candidate = body.candidates?.[0];
    if (!candidate) throw new AiProviderError(body.promptFeedback?.blockReason ? "blocked" : "bad_response");
    const parts = candidate.content?.parts ?? [];
    const calls = parts.flatMap((p) => {
      const parsed = geminiCall.safeParse(p);
      return parsed.success ? [parsed.data.functionCall] : [];
    });

    if (!calls.length) {
      const text = parts.map((p) => (typeof p.text === "string" && p.thought !== true ? p.text : "")).join("").trim();
      if (text) return text;
      throw new AiProviderError(candidate.finishReason && BLOCKED_FINISH.has(candidate.finishReason) ? "blocked" : "bad_response");
    }
    if (round === MAX_ROUNDS) break;

    // Bagian model dikembalikan apa adanya (termasuk tanda pemikiran) lalu disusul hasil alat.
    contents.push(candidate.content);
    const results = await Promise.all(
      calls.map(async (c) => ({ functionResponse: { name: c.name, response: { result: await runTool(tools, c.name, c.args ?? {}) } } })),
    );
    contents.push({ role: "user", parts: results });
  }
  throw new AiProviderError("too_complex");
}

const openaiResponse = z.object({
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullable().optional(),
        message: z.object({
          content: z.string().nullable().optional(),
          refusal: z.string().nullable().optional(),
          tool_calls: z.array(z.object({ id: z.string(), function: z.object({ name: z.string(), arguments: z.string() }) })).optional(),
        }),
      }),
    )
    .min(1),
});

async function askOpenAI({ apiKey, model, system, messages, tools, ...deps }: AskOptions): Promise<string> {
  const conversation: unknown[] = [{ role: "system", content: system }, ...messages.map((m) => ({ role: m.role, content: m.content }))];
  const declared = tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } }));

  for (let round = 0; round <= MAX_ROUNDS; round++) {
    const body = parse(
      openaiResponse,
      await call(
        `${OPENAI}/chat/completions`,
        {
          method: "POST",
          headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
          body: JSON.stringify({
            model,
            messages: conversation,
            tools: declared.length ? declared : undefined,
            max_completion_tokens: MAX_OUTPUT_TOKENS,
          }),
        },
        deps,
      ),
    );

    const choice = body.choices[0]!;
    const calls = choice.message.tool_calls ?? [];
    if (!calls.length) {
      const text = choice.message.content?.trim();
      if (text) return text;
      throw new AiProviderError(choice.finish_reason === "content_filter" || choice.message.refusal ? "blocked" : "bad_response");
    }
    if (round === MAX_ROUNDS) break;

    conversation.push({ role: "assistant", content: choice.message.content ?? null, tool_calls: calls.map((c) => ({ id: c.id, type: "function", function: c.function })) });
    for (const c of calls) {
      conversation.push({
        role: "tool",
        tool_call_id: c.id,
        content: JSON.stringify(await runTool(tools, c.function.name, parseArgs(c.function.arguments))),
      });
    }
  }
  throw new AiProviderError("too_complex");
}
