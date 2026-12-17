/** Penyedia & tingkat model. Nama model sungguhan dipilih dari daftar milik kunci pemilik (cepat berubah). */
export const AI_PROVIDERS = ["gemini", "openai"] as const;
export type AiProvider = (typeof AI_PROVIDERS)[number];

export const AI_TIERS = ["hemat", "pintar"] as const;
export type AiTier = (typeof AI_TIERS)[number];

export const PROVIDER_META: Record<
  AiProvider,
  { label: string; keyUrl: string; keySite: string; keyPlaceholder: string }
> = {
  gemini: { label: "Google Gemini", keyUrl: "https://aistudio.google.com/apikey", keySite: "aistudio.google.com", keyPlaceholder: "AIza…" },
  openai: { label: "OpenAI (GPT)", keyUrl: "https://platform.openai.com/api-keys", keySite: "platform.openai.com", keyPlaceholder: "sk-…" },
};

export const TIER_META: Record<AiTier, { label: string; hint: string }> = {
  hemat: { label: "Hemat", hint: "Cepat dan murah. Cukup untuk kebanyakan pertanyaan." },
  pintar: { label: "Pintar", hint: "Lebih teliti, tetapi lebih lambat dan lebih mahal." },
};

export const DAILY_LIMIT_DEFAULT = 30;
export const DAILY_LIMIT_PRESETS = [10, 30, 100] as const;
export const DAILY_LIMIT_MAX = 100_000;

/** Versi terbesar dari nama seperti "gemini-2.5-flash" / "gpt-5-mini"; model bernama lain (preview, tts, image…) dilewati. */
const PATTERNS: Record<AiProvider, Record<AiTier, RegExp[]>> = {
  // Model "flash" terbaru Gemini banyak berpikir dan bisa butuh puluhan detik, jadi Hemat memakai "flash-lite"
  // (1–2 detik) dan baru turun ke "flash" bila tidak ada. Pintar memakai "flash" terbaru, lalu "pro".
  gemini: {
    hemat: [/^gemini-(\d+(?:\.\d+)?)-flash-lite$/, /^gemini-(\d+(?:\.\d+)?)-flash$/],
    pintar: [/^gemini-(\d+(?:\.\d+)?)-flash$/, /^gemini-(\d+(?:\.\d+)?)-pro$/],
  },
  openai: {
    hemat: [/^gpt-(\d+(?:\.\d+)?)-mini$/],
    pintar: [/^gpt-(\d+(?:\.\d+)?)$/],
  },
};

/** Pilih model terbaru untuk satu tingkat dari daftar id model; null bila tidak ada yang cocok. */
export function pickModel(provider: AiProvider, tier: AiTier, modelIds: string[]): string | null {
  for (const pattern of PATTERNS[provider][tier]) {
    let best: { id: string; version: number } | null = null;
    for (const raw of modelIds) {
      const id = raw.replace(/^models\//, "");
      const match = pattern.exec(id);
      if (!match) continue;
      const version = Number(match[1]);
      if (!best || version > best.version) best = { id, version };
    }
    if (best) return best.id;
  }
  return null;
}
