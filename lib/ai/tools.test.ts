import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { resolveMonth } from "./tools";

describe("bulan dari argumen AI", () => {
  const now = new Date("2026-12-17T05:00:00Z");
  it("kosong = bulan berjalan", () => {
    expect(resolveMonth(undefined, now)).toBe("2026-12");
    expect(resolveMonth("", now)).toBe("2026-12");
  });
  it("bulan lalu dan bulan berjalan diterima", () => {
    expect(resolveMonth("2026-11", now)).toBe("2026-11");
    expect(resolveMonth("2026-12", now)).toBe("2026-12");
  });
  it("menolak format salah, bulan depan, dan terlalu lama", () => {
    expect(() => resolveMonth("Desember", now)).toThrow();
    expect(() => resolveMonth("2026-13", now)).toThrow();
    expect(() => resolveMonth("2027-01", now)).toThrow("belum terjadi");
    expect(() => resolveMonth("2015-01", now)).toThrow("terlalu lama");
  });
});
