import { randomBytes } from "node:crypto";

import { describe, expect, it } from "vitest";

import { AiConfigError, decryptSecret, encryptSecret, keyHint, loadSecret, parseSecret } from "./crypto";

const key = randomBytes(32);

describe("enkripsi kunci API", () => {
  it("bisa dibuka kembali dan tidak memuat teks asli", () => {
    const token = encryptSecret("AIzaSyContohKunci123", key);
    expect(token.startsWith("v1.")).toBe(true);
    expect(token).not.toContain("AIza");
    expect(decryptSecret(token, key)).toBe("AIzaSyContohKunci123");
  });

  it("tiap enkripsi berbeda (IV acak)", () => {
    expect(encryptSecret("sama", key)).not.toBe(encryptSecret("sama", key));
  });

  it("menolak kunci salah, data diubah, atau format asing", () => {
    const token = encryptSecret("rahasia", key);
    expect(() => decryptSecret(token, randomBytes(32))).toThrow();
    const parts = token.split(".");
    const tampered = [parts[0], parts[1], parts[2], Buffer.from("lain").toString("base64url")].join(".");
    expect(() => decryptSecret(tampered, key)).toThrow();
    expect(() => decryptSecret("v2.a.b.c", key)).toThrow();
    expect(() => decryptSecret("bukan-token", key)).toThrow();
    expect(() => decryptSecret(token + ".x", key)).toThrow();
  });

  it("rahasia server harus 64 karakter heks", () => {
    expect(parseSecret("a".repeat(64))).toHaveLength(32);
    expect(parseSecret("a".repeat(63))).toBeNull();
    expect(parseSecret("z".repeat(64))).toBeNull();
    expect(parseSecret(undefined)).toBeNull();
    expect(() => loadSecret({})).toThrow(AiConfigError);
    expect(loadSecret({ AI_KEY_ENCRYPTION_SECRET: "b".repeat(64) })).toHaveLength(32);
  });

  it("petunjuk kunci = 4 karakter terakhir", () => {
    expect(keyHint("sk-abcdef1234")).toBe("1234");
  });
});
