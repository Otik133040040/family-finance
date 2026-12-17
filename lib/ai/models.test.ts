import { describe, expect, it } from "vitest";

import { pickModel } from "./models";

describe("memilih model dari daftar", () => {
  const gemini = ["models/gemini-2.0-flash", "models/gemini-2.5-flash", "models/gemini-2.5-flash-lite", "models/gemini-2.5-pro", "models/gemini-3.5-flash", "models/gemini-3.1-pro-preview", "models/gemini-2.5-flash-image", "models/embedding-001"];
  const openai = ["gpt-4o", "gpt-4o-mini", "gpt-5", "gpt-5-mini", "gpt-5-mini-2025-08-07", "gpt-4.1", "gpt-4.1-mini", "gpt-image-1", "text-embedding-3-small", "o3"];

  it("Gemini: versi terbaru yang stabil", () => {
    expect(pickModel("gemini", "hemat", gemini)).toBe("gemini-2.5-flash-lite");
    expect(pickModel("gemini", "pintar", gemini)).toBe("gemini-3.5-flash");
  });

  it("Gemini Hemat turun ke flash bila tidak ada flash-lite", () => {
    expect(pickModel("gemini", "hemat", ["models/gemini-3.5-flash", "models/gemini-2.5-pro"])).toBe("gemini-3.5-flash");
  });

  it("OpenAI: versi terbaru, tanpa varian bertanggal atau khusus", () => {
    expect(pickModel("openai", "hemat", openai)).toBe("gpt-5-mini");
    expect(pickModel("openai", "pintar", openai)).toBe("gpt-5");
  });

  it("tidak ada yang cocok → null", () => {
    expect(pickModel("gemini", "hemat", ["models/embedding-001"])).toBeNull();
    expect(pickModel("openai", "pintar", [])).toBeNull();
  });
});
