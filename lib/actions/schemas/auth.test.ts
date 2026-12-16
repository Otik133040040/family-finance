import { describe, expect, it } from "vitest";

import { createFamilySchema, joinFamilySchema, resetPasswordSchema, signUpSchema } from "./auth";

describe("skema auth", () => {
  it("daftar: password minimal 8, email valid, nama di-trim", () => {
    expect(signUpSchema.safeParse({ name: " Budi ", email: "budi@contoh.id", password: "12345678" })).toMatchObject({
      success: true,
      data: { name: "Budi" },
    });
    expect(signUpSchema.safeParse({ name: "Budi", email: "budi@contoh.id", password: "1234567" }).success).toBe(false);
    expect(signUpSchema.safeParse({ name: "Budi", email: "bukan-email", password: "12345678" }).success).toBe(false);
    expect(signUpSchema.safeParse({ name: "  ", email: "budi@contoh.id", password: "12345678" }).success).toBe(false);
  });

  it("reset password: konfirmasi harus sama", () => {
    const r = resetPasswordSchema.safeParse({ password: "12345678", confirm: "12345679" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]).toMatchObject({ path: ["confirm"], message: "Konfirmasi password tidak sama" });
  });

  it("gabung: kode tidak peka huruf besar/kecil, 8 karakter", () => {
    expect(joinFamilySchema.parse({ inviteCode: " ab12cd34 ", displayName: "Sari" }).inviteCode).toBe("AB12CD34");
    expect(joinFamilySchema.safeParse({ inviteCode: "ab12cd3", displayName: "Sari" }).success).toBe(false);
    expect(joinFamilySchema.safeParse({ inviteCode: "ab12cd3!", displayName: "Sari" }).success).toBe(false);
  });

  it("buat keluarga: nama maksimal 80", () => {
    expect(createFamilySchema.safeParse({ familyName: "Keluarga Santoso", displayName: "Budi" }).success).toBe(true);
    expect(createFamilySchema.safeParse({ familyName: "x".repeat(81), displayName: "Budi" }).success).toBe(false);
  });
});
