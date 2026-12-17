import { z } from "zod";

import { DAILY_LIMIT_MAX, AI_PROVIDERS, AI_TIERS } from "./models";
import { HISTORY_MAX_CHARS, HISTORY_MAX_MESSAGES, QUESTION_MAX_CHARS } from "./limits";

/** Isi permintaan ke /ai/tanya: obrolan terakhir, pesan terakhir harus dari pengguna. */
export const askSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1, "Tulis pertanyaannya dulu").max(HISTORY_MAX_CHARS),
      }),
    )
    .min(1)
    .max(HISTORY_MAX_MESSAGES)
    .refine((m) => m.at(-1)?.role === "user", "Pesan terakhir harus pertanyaan")
    .refine((m) => (m.at(-1)?.content.length ?? 0) <= QUESTION_MAX_CHARS, `Pertanyaan maksimal ${QUESTION_MAX_CHARS} karakter`),
});

const API_KEY = z
  .string()
  .trim()
  .min(20, "Kunci terlalu pendek. Salin utuh dari situs penyedia")
  .max(300, "Kunci terlalu panjang")
  .regex(/^[\x21-\x7e]+$/, "Kunci tidak boleh mengandung spasi atau huruf aneh");

export const aiSettingsSchema = z.object({
  provider: z.enum(AI_PROVIDERS, { error: "Pilih penyedia AI" }),
  tier: z.enum(AI_TIERS, { error: "Pilih tingkat model" }),
  /** Kosong = pakai kunci yang sudah tersimpan. */
  apiKey: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), API_KEY.optional()),
  /** null = tanpa batas. */
  dailyLimit: z
    .number({ error: "Batas harian harus berupa angka" })
    .int("Batas harian harus bilangan bulat")
    .min(1, "Batas harian minimal 1")
    .max(DAILY_LIMIT_MAX, "Batas harian terlalu besar")
    .nullable(),
});

export type AiSettingsInput = z.infer<typeof aiSettingsSchema>;
