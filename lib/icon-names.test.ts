import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { CATEGORY_ICONS } from "./category-options";
import names from "./icon-names.json";
import { WALLET_TYPE_META } from "./wallets";

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /(?<!\.test)\.tsx?$/.test(entry.name) ? [path] : [];
  });

/** Nama ikon yang tertulis langsung di kode: icon="x", icon: "x", <Icon name={a ? "x" : "y"}>. */
function literalIcons(code: string) {
  const found = [...code.matchAll(/\bicon(?:=|: )"([a-z0-9_]+)"/g)].map((m) => m[1]);
  for (const [, value] of code.matchAll(/<Icon\s+name=("[a-z0-9_]+"|\{[^}]*\})/g)) {
    found.push(...[...value.matchAll(/(?<![=!]== )"([a-z0-9_]+)"/g)].map((m) => m[1]));
  }
  return found;
}

describe("font ikon", () => {
  // Ikon yang tidak ada di font subset tampil sebagai teks. Setelah menambah: `npm run icons`.
  it("memuat semua ikon yang dipakai aplikasi", () => {
    const used = new Set([
      ...["app", "components", "lib"].flatMap(sources).flatMap((f) => literalIcons(readFileSync(f, "utf8"))),
      ...CATEGORY_ICONS,
      ...Object.values(WALLET_TYPE_META).map((w) => w.icon),
    ]);
    expect([...used].filter((name) => !names.includes(name))).toEqual([]);
  });
});
