import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Enkripsi kunci API sebelum disimpan (AES-256-GCM). Format: "v1.<iv>.<tag>.<data>" (base64url).
 * Rahasia server `AI_KEY_ENCRYPTION_SECRET` = 64 karakter heks (32 byte), hanya ada di env, bukan di database.
 */
const VERSION = "v1";

export class AiConfigError extends Error {
  constructor() {
    super("AI_KEY_ENCRYPTION_SECRET belum diatur");
    this.name = "AiConfigError";
  }
}

/** Ubah rahasia heks 64 karakter menjadi kunci 32 byte; null bila tidak valid. */
export function parseSecret(hex: string | undefined): Buffer | null {
  if (!hex || !/^[0-9a-fA-F]{64}$/.test(hex)) return null;
  return Buffer.from(hex, "hex");
}

export function loadSecret(env: Record<string, string | undefined> = process.env): Buffer {
  const key = parseSecret(env.AI_KEY_ENCRYPTION_SECRET);
  if (!key) throw new AiConfigError();
  return key;
}

export function encryptSecret(plain: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [VERSION, iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

/** Lempar error bila format salah, kunci salah, atau isinya diubah orang lain. */
export function decryptSecret(token: string, key: Buffer): string {
  const [version, iv, tag, data, extra] = token.split(".");
  if (version !== VERSION || !iv || !tag || !data || extra !== undefined) throw new Error("Format kunci terenkripsi tidak dikenal");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

/** 4 karakter terakhir, untuk ditampilkan sebagai "…abcd". */
export function keyHint(apiKey: string): string {
  return apiKey.slice(-4);
}
