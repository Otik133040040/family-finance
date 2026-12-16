import { describe, expect, it } from "vitest";

import { toCsv } from "@/lib/csv";
import { buildRows, detectMapping, parseAmount, parseCsv, parseDate, type ImportDefaults, type ImportRefs } from "./import";

const refs: ImportRefs = {
  wallets: [
    { id: "w1", name: "BCA" },
    { id: "w2", name: "GoPay" },
  ],
  members: [{ id: "m1", name: "Budi" }],
  categories: [
    { id: "c1", name: "Makan & Minum", kind: "expense" },
    { id: "c2", name: "Gaji", kind: "income" },
    { id: "c3", name: "Lainnya", kind: "expense" },
  ],
};
const defaults: ImportDefaults = {
  type: "expense",
  walletId: "w1",
  memberId: "m1",
  expenseCategoryId: "c3",
  incomeCategoryId: "c2",
};

describe("impor CSV", () => {
  it("membaca tanggal dan nominal format Indonesia", () => {
    for (const v of ["2026-12-14", "14/12/2026", "14-12-2026", "14 Des 2026", "14 Desember 2026"])
      expect(parseDate(v)).toBe("2026-12-14");
    expect(parseDate("31/02/2026")).toBeNull();
    expect(parseDate("12/14/2026")).toBeNull();
    expect(parseAmount("Rp1.500.000")).toBe(1500000);
    expect(parseAmount("-45000")).toBe(-45000);
    expect(parseAmount("-Rp45.000")).toBe(-45000);
    expect(parseAmount("(45.000)")).toBe(-45000);
    expect(parseAmount("1500000,00")).toBe(1500000);
    expect(parseAmount("1,500,000")).toBe(1500000);
    expect(parseAmount("lima ribu")).toBeNull();
  });

  it("membaca kembali CSV ekspor sendiri", () => {
    const rows = parseCsv(toCsv([["Tanggal", "Catatan"], ["2026-12-14", '=1+1; "x"']]));
    expect(rows).toEqual([["Tanggal", "Catatan"], ["2026-12-14", '=1+1; "x"']]);
  });

  it("memakai pemisah koma bila perlu", () => {
    expect(parseCsv('a,b\n1,"2,5"\n\n')).toEqual([["a", "b"], ["1", "2,5"]]);
  });

  it("memetakan baris dan melaporkan yang tidak valid per baris", () => {
    const [header, ...body] = parseCsv(
      [
        "Tanggal;Jam;Jenis;Kategori;Dompet;Dompet tujuan;Anggota;Nominal;Catatan",
        "14/12/2026;10.30;Pengeluaran;makan & minum;bca;;Budi;45.000;Soto",
        "14/12/2026;;Transfer;;BCA;GoPay;;100000;",
        "14/12/2026;;;;;;;25000;pakai default",
        "14/12/2026;;Pemasukan;Jajan;BCA;;;1000;",
        "besok;;;;;;;1000;",
      ].join("\n"),
    );
    const result = buildRows(body, detectMapping(header), refs, defaults);
    expect(result[0]).toMatchObject({
      line: 2,
      input: { type: "expense", categoryId: "c1", walletId: "w1", amount: 45000, time: "10:30" },
    });
    expect(result[1]).toMatchObject({ input: { type: "transfer", toWalletId: "w2" } });
    expect(result[2]).toMatchObject({ input: { type: "expense", categoryId: "c3", memberId: "m1" } });
    expect(result[3]).toMatchObject({ line: 5, error: 'Kategori tidak ditemukan: "Jajan"' });
    expect(result[4]).toMatchObject({ line: 6, error: 'Tanggal tidak dikenali: "besok"' });
  });

  it("menentukan jenis dari tanda", () => {
    const rows = buildRows(
      [
        ["14/12/2026", "-5000"],
        ["14/12/2026", "5000"],
      ],
      detectMapping(["tanggal", "jumlah"]),
      refs,
      { ...defaults, type: "sign" },
    );
    expect(rows.map((r) => "input" in r && r.input.type)).toEqual(["expense", "income"]);
  });
});
