import { describe, expect, it } from "vitest";

import { AiProviderError, classifyHttpError, classifyThrown, friendlyAiMessage, needsSettings, type AiErrorKind } from "./errors";

const openai = (code: string, message = "x") => ({ error: { message, type: code, code } });
const google = (status: string, message = "x") => ({ error: { code: 0, status, message } });

describe("jenis error penyedia", () => {
  it("kunci salah", () => {
    expect(classifyHttpError(401, openai("invalid_api_key"))).toBe("bad_key");
    expect(classifyHttpError(403, google("PERMISSION_DENIED"))).toBe("bad_key");
    expect(classifyHttpError(400, google("INVALID_ARGUMENT", "API key not valid. Please pass a valid API key."))).toBe("bad_key");
  });

  it("saldo/jatah habis vs terlalu sering", () => {
    expect(classifyHttpError(429, openai("insufficient_quota", "You exceeded your current quota"))).toBe("quota");
    expect(classifyHttpError(429, google("RESOURCE_EXHAUSTED", "You exceeded your current quota"))).toBe("quota");
    expect(classifyHttpError(402, {})).toBe("quota");
    expect(classifyHttpError(429, openai("rate_limit_exceeded", "Rate limit reached for requests"))).toBe("rate_limit");
    expect(classifyHttpError(429, null)).toBe("rate_limit");
  });

  it("model tidak ada", () => {
    expect(classifyHttpError(404, openai("model_not_found"))).toBe("model_missing");
    expect(classifyHttpError(404, google("NOT_FOUND", "models/x is not found"))).toBe("model_missing");
    expect(classifyHttpError(400, google("INVALID_ARGUMENT", "model is not supported"))).toBe("model_missing");
  });

  it("gangguan penyedia dan lainnya", () => {
    expect(classifyHttpError(500, {})).toBe("outage");
    expect(classifyHttpError(503, google("UNAVAILABLE"))).toBe("outage");
    expect(classifyHttpError(418, "teks")).toBe("unknown");
    expect(classifyHttpError(400, undefined)).toBe("unknown");
  });

  it("error saat memanggil", () => {
    expect(classifyThrown(new DOMException("t", "TimeoutError"))).toBe("timeout");
    expect(classifyThrown(new DOMException("t", "AbortError"))).toBe("timeout");
    expect(classifyThrown(new TypeError("fetch failed"))).toBe("network");
    expect(classifyThrown(new AiProviderError("blocked"))).toBe("blocked");
    expect(classifyThrown(new Error("lain"))).toBe("unknown");
  });
});

describe("pesan untuk pengguna", () => {
  const kinds: AiErrorKind[] = ["bad_key", "quota", "rate_limit", "model_missing", "outage", "timeout", "network", "blocked", "too_complex", "bad_response", "unknown"];

  it("semua jenis punya kalimat Indonesia tanpa istilah teknis", () => {
    for (const kind of kinds) for (const audience of ["owner", "member"] as const) {
      const text = friendlyAiMessage(kind, audience);
      expect(text.length).toBeGreaterThan(20);
      expect(text).not.toMatch(/\b(\d{3}|HTTP|429|401|API error|RESOURCE_EXHAUSTED|JSON)\b/);
    }
  });

  it("anggota diarahkan ke pemilik untuk soal kunci dan saldo", () => {
    expect(friendlyAiMessage("quota", "member")).toContain("Hubungi pemilik keluarga");
    expect(friendlyAiMessage("bad_key", "member")).toContain("pemilik keluarga");
    expect(friendlyAiMessage("bad_key", "owner")).toContain("Pengaturan → AI");
  });

  it("tautan pengaturan hanya untuk masalah kunci/saldo/model", () => {
    expect(kinds.filter(needsSettings)).toEqual(["bad_key", "quota", "model_missing"]);
  });
});
