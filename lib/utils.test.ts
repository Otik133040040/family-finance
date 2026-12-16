import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("cn", () => {
  it("ukuran teks kustom tidak dibuang oleh warna teks", () => {
    const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
    const sizes = [...css.matchAll(/^\s*--text-([a-z]+(?:-[a-z]+)*):/gm)].map((m) => m[1]);
    expect(sizes.length).toBeGreaterThan(10);
    for (const size of sizes) {
      expect(cn(`text-${size}`, "text-expense")).toBe(`text-${size} text-expense`);
    }
  });

  it("kelas yang bertabrakan tetap digantikan", () => {
    expect(cn("text-base", "text-headline-md")).toBe("text-headline-md");
    expect(cn("p-4", "p-page-margin")).toBe("p-page-margin");
    expect(cn("text-expense", "text-income")).toBe("text-income");
  });
});
