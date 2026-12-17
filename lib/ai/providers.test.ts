import { describe, expect, it, vi } from "vitest";

import { AiProviderError } from "./errors";
import { askAi, listModels, MAX_ROUNDS, runTool, type FetchLike, type ToolDef } from "./providers";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const fake = (...responses: Response[]) => {
  const queue = [...responses];
  const fn = vi.fn<FetchLike>(async () => queue.shift() ?? json({}, 500));
  return fn;
};
const echo: ToolDef = {
  name: "ringkasan_bulan",
  description: "x",
  parameters: { type: "object", properties: {} },
  run: async (args) => ({ diterima: args, total: 123 }),
};
const base = { apiKey: "KUNCI-RAHASIA", system: "sistem", messages: [{ role: "user" as const, content: "halo" }], tools: [echo] };
const kind = async (promise: Promise<unknown>) => promise.then(() => "ok", (e: unknown) => (e instanceof AiProviderError ? e.kind : "lain"));

const geminiText = (text: string) => json({ candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP" }] });
const geminiCall = (name: string, args: unknown) =>
  json({ candidates: [{ content: { role: "model", parts: [{ functionCall: { name, args }, thoughtSignature: "sig" }] } }] });
const openaiText = (content: string) => json({ choices: [{ finish_reason: "stop", message: { content } }] });
const openaiCall = (name: string, args: string) =>
  json({ choices: [{ finish_reason: "tool_calls", message: { content: null, tool_calls: [{ id: "c1", type: "function", function: { name, arguments: args } }] } }] });

describe("gangguan sesaat", () => {
  it("503 sekali dicoba ulang dan berhasil", async () => {
    const f = fake(json({}, 503), geminiText("Berhasil"));
    expect(await askAi({ ...base, provider: "gemini", model: "m", fetchImpl: f })).toBe("Berhasil");
    expect(f).toHaveBeenCalledTimes(2);
  });
});

describe("Gemini", () => {
  it("menjawab langsung; kunci di header, bukan di URL", async () => {
    const f = fake(geminiText("Jawaban"));
    expect(await askAi({ ...base, provider: "gemini", model: "gemini-x", fetchImpl: f })).toBe("Jawaban");
    const [url, init] = f.mock.calls[0]!;
    expect(url).toContain("/models/gemini-x:generateContent");
    expect(url).not.toContain("KUNCI-RAHASIA");
    expect((init!.headers as Record<string, string>)["x-goog-api-key"]).toBe("KUNCI-RAHASIA");
  });

  it("memakai alat lalu menjawab, dan mengembalikan bagian model apa adanya", async () => {
    const f = fake(geminiCall("ringkasan_bulan", { bulan: "2026-12" }), geminiText("Selesai"));
    expect(await askAi({ ...base, provider: "gemini", model: "m", fetchImpl: f })).toBe("Selesai");
    const second = JSON.parse(f.mock.calls[1]![1]!.body as string);
    expect(second.contents).toHaveLength(3);
    expect(second.contents[1].parts[0].thoughtSignature).toBe("sig");
    expect(second.contents[2].parts[0].functionResponse.response.result).toEqual({ diterima: { bulan: "2026-12" }, total: 123 });
  });

  it("terlalu banyak putaran alat → too_complex", async () => {
    const f = fake(...Array.from({ length: MAX_ROUNDS + 1 }, () => geminiCall("ringkasan_bulan", {})));
    expect(await kind(askAi({ ...base, provider: "gemini", model: "m", fetchImpl: f }))).toBe("too_complex");
  });

  it("diblokir filter keamanan", async () => {
    expect(await kind(askAi({ ...base, provider: "gemini", model: "m", fetchImpl: fake(json({ promptFeedback: { blockReason: "SAFETY" } })) }))).toBe("blocked");
    expect(await kind(askAi({ ...base, provider: "gemini", model: "m", fetchImpl: fake(json({ candidates: [{ finishReason: "SAFETY" }] })) }))).toBe("blocked");
  });

  it("error HTTP dan respons aneh", async () => {
    const run = (r: Response) => kind(askAi({ ...base, provider: "gemini", model: "m", fetchImpl: fake(r) }));
    expect(await run(json({ error: { status: "RESOURCE_EXHAUSTED", message: "quota" } }, 429))).toBe("quota");
    expect(await run(json({ error: { status: "INVALID_ARGUMENT", message: "API key not valid" } }, 400))).toBe("bad_key");
    expect(await run(json({}, 503))).toBe("outage");
    expect(await run(json({ candidates: "salah" }))).toBe("bad_response");
    expect(await run(new Response("bukan json", { status: 200 }))).toBe("bad_response");
  });

  it("tanpa koneksi / waktu habis", async () => {
    const net = vi.fn<FetchLike>(async () => { throw new TypeError("fetch failed"); });
    expect(await kind(askAi({ ...base, provider: "gemini", model: "m", fetchImpl: net }))).toBe("network");
    const slow = vi.fn<FetchLike>(async () => { throw new DOMException("t", "TimeoutError"); });
    expect(await kind(askAi({ ...base, provider: "gemini", model: "m", fetchImpl: slow }))).toBe("timeout");
  });

  it("daftar model hanya yang bisa generateContent", async () => {
    const f = fake(json({ models: [{ name: "models/gemini-2.5-flash", supportedGenerationMethods: ["generateContent"] }, { name: "models/embedding-001", supportedGenerationMethods: ["embedContent"] }] }));
    expect(await listModels("gemini", "k", { fetchImpl: f })).toEqual(["gemini-2.5-flash"]);
  });
});

describe("OpenAI", () => {
  it("menjawab; kunci di header Authorization", async () => {
    const f = fake(openaiText("Jawaban"));
    expect(await askAi({ ...base, provider: "openai", model: "gpt-x", fetchImpl: f })).toBe("Jawaban");
    const [url, init] = f.mock.calls[0]!;
    expect(url).not.toContain("KUNCI-RAHASIA");
    expect((init!.headers as Record<string, string>).authorization).toBe("Bearer KUNCI-RAHASIA");
    const sent = JSON.parse(init!.body as string);
    expect(sent.max_completion_tokens).toBeGreaterThan(0);
    expect(sent.messages[0]).toEqual({ role: "system", content: "sistem" });
  });

  it("memakai alat lalu menjawab", async () => {
    const f = fake(openaiCall("ringkasan_bulan", '{"bulan":"2026-12"}'), openaiText("Selesai"));
    expect(await askAi({ ...base, provider: "openai", model: "m", fetchImpl: f })).toBe("Selesai");
    const second = JSON.parse(f.mock.calls[1]![1]!.body as string);
    const tool = second.messages.at(-1);
    expect(tool.role).toBe("tool");
    expect(tool.tool_call_id).toBe("c1");
    expect(JSON.parse(tool.content)).toEqual({ diterima: { bulan: "2026-12" }, total: 123 });
  });

  it("argumen rusak tidak menjatuhkan; alat tak dikenal dan alat yang gagal dilaporkan ke model", async () => {
    const f = fake(openaiCall("ringkasan_bulan", "{rusak"), openaiText("ok"));
    expect(await askAi({ ...base, provider: "openai", model: "m", fetchImpl: f })).toBe("ok");
    expect(await runTool([echo], "tidak_ada", {})).toEqual({ galat: "Alat tidak dikenal" });
    const broken: ToolDef = { ...echo, run: async () => { throw new Error("rahasia internal"); } };
    expect(await runTool([broken], "ringkasan_bulan", {})).toEqual({ galat: "Data tidak bisa diambil" });
  });

  it("hasil alat terlalu panjang dipotong", async () => {
    const big: ToolDef = { ...echo, run: async () => ({ x: "a".repeat(50_000) }) };
    const result = (await runTool([big], "ringkasan_bulan", {})) as { catatan: string; data: string };
    expect(result.catatan).toContain("dipotong");
    expect(result.data.length).toBeLessThanOrEqual(12_000);
  });

  it("error & penolakan", async () => {
    const run = (r: Response) => kind(askAi({ ...base, provider: "openai", model: "m", fetchImpl: fake(r) }));
    expect(await run(json({ error: { code: "insufficient_quota", type: "insufficient_quota" } }, 429))).toBe("quota");
    expect(await run(json({ error: { code: "invalid_api_key" } }, 401))).toBe("bad_key");
    expect(await run(json({ error: { code: "model_not_found" } }, 404))).toBe("model_missing");
    expect(await run(json({ choices: [{ finish_reason: "content_filter", message: { content: null } }] }))).toBe("blocked");
    expect(await run(json({ choices: [] }))).toBe("bad_response");
  });

  it("daftar model", async () => {
    expect(await listModels("openai", "k", { fetchImpl: fake(json({ data: [{ id: "gpt-5" }, { id: "gpt-5-mini" }] })) })).toEqual(["gpt-5", "gpt-5-mini"]);
  });
});
