import { describe, expect, it } from "vitest";

import { toCsv } from "./csv";

describe("toCsv", () => {
  it("BOM, titik koma, angka utuh, dan pengutipan", () => {
    expect(toCsv([["Catatan", "Nominal"], ['beli "apel"; jeruk', 15000]])).toBe(
      '\uFEFFCatatan;Nominal\r\n"beli ""apel""; jeruk";15000\r\n',
    );
  });

  it("menetralkan rumus spreadsheet", () => {
    expect(toCsv([["=1+1", "@x", "-2", -2]])).toBe("\uFEFF'=1+1;'@x;'-2;-2\r\n");
  });
});
