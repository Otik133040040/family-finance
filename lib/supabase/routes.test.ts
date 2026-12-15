import { describe, expect, it } from "vitest";

import { isGuestOnlyPath, isPublicPath, safeNextPath } from "./routes";

describe("routes", () => {
  it("rute publik", () => {
    expect(isPublicPath("/masuk")).toBe(true);
    expect(isPublicPath("/auth/callback")).toBe(true);
    expect(isPublicPath("/reset-password")).toBe(true);
    expect(isPublicPath("/")).toBe(false);
    expect(isPublicPath("/masukan")).toBe(false);
    expect(isPublicPath("/onboarding")).toBe(false);
    expect(isPublicPath("/dev/tokens")).toBe(false);
    expect(isPublicPath("/dev/tokens", { dev: true })).toBe(true);
  });

  it("rute khusus tamu", () => {
    expect(isGuestOnlyPath("/daftar")).toBe(true);
    expect(isGuestOnlyPath("/reset-password")).toBe(false);
  });

  it("safeNextPath mencegah open redirect", () => {
    expect(safeNextPath("/transaksi?bulan=2026-12")).toBe("/transaksi?bulan=2026-12");
    expect(safeNextPath("//evil.com")).toBe("/");
    expect(safeNextPath("/\\evil.com")).toBe("/");
    expect(safeNextPath("https://evil.com")).toBe("/");
    expect(safeNextPath(null, "/x")).toBe("/x");
  });
});
