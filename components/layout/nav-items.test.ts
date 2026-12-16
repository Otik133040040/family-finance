import { describe, expect, it } from "vitest";

import { isActive, MAIN_NAV, monthMaxOffset, withMonth } from "./nav-items";
import { resolveMonth } from "./month-picker";

describe("navigasi", () => {
  it("menu aktif sesuai rute", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/transaksi", "/")).toBe(false);
    expect(isActive("/transaksi/baru", "/transaksi")).toBe(true);
    expect(isActive("/transaksional", "/transaksi")).toBe(false);
  });

  it("link membawa ?bulan= hanya untuk halaman berbasis bulan", () => {
    const [home, , , wallet] = MAIN_NAV;
    expect(withMonth(home, "2026-11")).toBe("/?bulan=2026-11");
    expect(withMonth(home, null)).toBe("/");
    expect(withMonth(wallet, "2026-11")).toBe("/dompet");
  });

  it("batas bulan: Beranda/Transaksi 0, Anggaran +1, lainnya tanpa pemilih", () => {
    expect(monthMaxOffset("/")).toBe(0);
    expect(monthMaxOffset("/transaksi")).toBe(0);
    expect(monthMaxOffset("/anggaran")).toBe(1);
    expect(monthMaxOffset("/dompet")).toBeNull();
    expect(resolveMonth("2027-05", "2026-12", 0)).toBe("2026-12");
    expect(resolveMonth("2027-05", "2026-12", 1)).toBe("2027-01");
    expect(resolveMonth("2026-03", "2026-12", 0)).toBe("2026-03");
    expect(resolveMonth("salah", "2026-12", 0)).toBe("2026-12");
  });
});
