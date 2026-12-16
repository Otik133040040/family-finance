import { describe, expect, it } from "vitest";

import { categorySchema, memberSchema } from "./settings";

const category = {
  name: " Kopi ",
  kind: "expense",
  icon: "local_cafe",
  color: "food",
  bucket: "keinginan",
};

describe("categorySchema", () => {
  it("merapikan nilai dan membuang bucket pada kategori pemasukan", () => {
    expect(categorySchema.parse(category)).toMatchObject({
      name: "Kopi",
      color: "food",
      bucket: "keinginan",
    });
    expect(
      categorySchema.parse({ ...category, kind: "income", color: "" }),
    ).toMatchObject({
      color: null,
      bucket: null,
    });
  });

  it("menolak ikon, warna, dan nama yang tidak valid", () => {
    expect(
      categorySchema.safeParse({ ...category, icon: "<script>" }).success,
    ).toBe(false);
    expect(
      categorySchema.safeParse({ ...category, color: "merah" }).success,
    ).toBe(false);
    expect(categorySchema.safeParse({ ...category, name: "  " }).success).toBe(
      false,
    );
  });
});

describe("memberSchema", () => {
  it("wajib nama 1–40 karakter", () => {
    expect(
      memberSchema.safeParse({ displayName: "Raka", avatarColor: "teal" })
        .success,
    ).toBe(true);
    expect(
      memberSchema.safeParse({
        displayName: "x".repeat(41),
        avatarColor: "teal",
      }).success,
    ).toBe(false);
  });
});
