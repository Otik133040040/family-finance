import { describe, expect, it } from "vitest";

import { canSyncGold, goldSourceText, goldValue, GOLD_SOURCES, pickGoldPrice } from "./gold";

const row = (over: Record<string, unknown>) => ({
  material: "gold",
  materialType: "UBS",
  weight: 1,
  sellPrice: 2356000,
  buybackPrice: 2173000,
  recordedDate: "2026-12-17",
  ...over,
});
const [antam, ubs, galeri] = GOLD_SOURCES;

describe("harga emas", () => {
  it("memilih emas 1 gram milik tiap acuan", () => {
    const data = [
      row({ materialType: "GALERI 24", sellPrice: 2333000, buybackPrice: 2197000 }),
      row({ materialType: "UBS", weight: 5 }),
      row({ materialType: "UBS" }),
    ];
    expect(pickGoldPrice(ubs, data)).toMatchObject({ id: "ubs", buyback: 2173000, sell: 2356000, date: "2026-12-17" });
    expect(pickGoldPrice(galeri, data)).toMatchObject({ id: "galeri24", buyback: 2197000 });
    expect(pickGoldPrice(antam, data)).toBeNull();
  });

  it("Antam: lewati Certicard, ambil LM Antam 1 gram", () => {
    const data = [
      row({ materialType: "Logam Mulia ANTAM Certicard gramasi 100 gram" }),
      row({ materialType: "LM Antam produksi tahun 2026", weight: 0.5, buybackPrice: 1025000, sellPrice: 1285000 }),
      row({ materialType: "LM Antam produksi tahun 2026", sellPrice: 2470000, buybackPrice: 2200000 }),
    ];
    expect(pickGoldPrice(antam, data)).toMatchObject({ buyback: 2200000, sell: 2470000 });
  });

  it("menolak harga yang tidak masuk akal atau data rusak", () => {
    expect(pickGoldPrice(ubs, [row({ buybackPrice: 0 })])).toBeNull();
    expect(pickGoldPrice(ubs, [row({ sellPrice: 2000000, buybackPrice: 2500000 })])).toBeNull();
    expect(pickGoldPrice(ubs, [row({ buybackPrice: 21730 })])).toBeNull();
    expect(pickGoldPrice(ubs, [{ foo: 1 }, null, "x"])).toBeNull();
    expect(pickGoldPrice(ubs, { data: [] })).toBeNull();
    expect(pickGoldPrice(ubs, [row({ material: "silver" })])).toBeNull();
  });

  it("menghitung nilai dan keterangan", () => {
    const price = pickGoldPrice(antam, [row({ materialType: "LM Antam produksi tahun 2026", buybackPrice: 2200000, sellPrice: 2470000 })])!;
    expect(goldValue(price, 2)).toBe(4400000);
    expect(goldValue(price, 0.5)).toBe(1100000);
    expect(goldSourceText(price)).toBe("Harga beli kembali Antam (Aneka Logam), 17 Des 2026");
    expect(goldSourceText(price).length).toBeLessThanOrEqual(80);
  });

  it("hanya emas dalam gram yang punya jumlah", () => {
    expect(canSyncGold({ assetType: "emas", unitLabel: "gram", quantity: 1 })).toBe(true);
    expect(canSyncGold({ assetType: "emas", unitLabel: "gram", quantity: 0 })).toBe(false);
    expect(canSyncGold({ assetType: "emas", unitLabel: "Unit", quantity: 1 })).toBe(false);
    expect(canSyncGold({ assetType: "reksa_dana", unitLabel: "gram", quantity: 1 })).toBe(false);
  });
});
