import { describe, expect, it } from "vitest";

import { sortByUsage } from "./categories";
import { pressKey } from "./keypad";

describe("keypad", () => {
  it("menambah digit, 000, dan hapus", () => {
    expect(pressKey(0, "000")).toBe(0);
    expect(pressKey(0, "5")).toBe(5);
    expect(pressKey(5, "0")).toBe(50);
    expect(pressKey(50, "000")).toBe(50_000);
    expect(pressKey(50_000, "hapus")).toBe(5_000);
    expect(pressKey(0, "hapus")).toBe(0);
  });

  it("tidak melewati Rp999.999.999.999", () => {
    expect(pressKey(999_999_999_999, "9")).toBe(999_999_999_999);
    expect(pressKey(1_000_000_000, "000")).toBe(1_000_000_000);
  });
});

describe("sortByUsage", () => {
  it("paling sering dipakai lebih dulu, sisanya urutan semula", () => {
    const cats = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(sortByUsage(cats, ["c", "c", "b", null]).map((c) => c.id)).toEqual(["c", "b", "a"]);
    expect(sortByUsage(cats, []).map((c) => c.id)).toEqual(["a", "b", "c"]);
  });
});
