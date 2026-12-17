/**
 * Harga emas hari ini dari Logam Mulia API (github.com/iamutaki/logam-mulia-api).
 * Dipakai hanya untuk aset emas berjumlah gram. Semua fungsi murni.
 */
import { z } from "zod";

import { formatTanggal } from "@/lib/format";

export const GOLD_API = "https://logam-mulia-api.iamutaki.workers.dev/api/prices";

type Row = { materialType: string };
export type GoldEndpoint = "anekalogam" | "galeri24";

/** Acuan yang ditawarkan. Harga yang dipakai = harga beli kembali (buyback) per gram, emas batangan 1 gram. */
export const GOLD_SOURCES = [
  {
    id: "antam",
    label: "Antam",
    provider: "Aneka Logam",
    endpoint: "anekalogam" as GoldEndpoint,
    match: (r: Row) => /^LM Antam/i.test(r.materialType) && !/certicard/i.test(r.materialType),
  },
  {
    id: "ubs",
    label: "UBS",
    provider: "Galeri 24",
    endpoint: "galeri24" as GoldEndpoint,
    match: (r: Row) => r.materialType.trim().toUpperCase() === "UBS",
  },
  {
    id: "galeri24",
    label: "Galeri 24",
    provider: "Galeri 24",
    endpoint: "galeri24" as GoldEndpoint,
    match: (r: Row) => r.materialType.trim().toUpperCase() === "GALERI 24",
  },
] as const;

export type GoldSourceId = (typeof GOLD_SOURCES)[number]["id"];
export const GOLD_SOURCE_IDS = GOLD_SOURCES.map((s) => s.id) as [GoldSourceId, ...GoldSourceId[]];

export type GoldPrice = {
  id: GoldSourceId;
  label: string;
  provider: string;
  /** Nama produk di sumbernya. */
  product: string;
  /** Rp per gram yang biasanya diterima bila emas dijual kembali. */
  buyback: number;
  /** Rp per gram untuk membeli. */
  sell: number;
  /** Tanggal harga menurut sumber (YYYY-MM-DD). */
  date: string;
};

const rowSchema = z.object({
  material: z.string(),
  materialType: z.string(),
  weight: z.number(),
  sellPrice: z.number(),
  buybackPrice: z.number(),
  recordedDate: z.string(),
});

/** Batas wajar per gram, supaya salah baca (scraping) tidak masuk ke nilai aset. */
const MIN_PRICE = 100_000;
const MAX_PRICE = 100_000_000;

/** Ambil harga emas 1 gram milik `source` dari isi `data` API; null bila tidak ada yang masuk akal. */
export function pickGoldPrice(source: (typeof GOLD_SOURCES)[number], data: unknown): GoldPrice | null {
  if (!Array.isArray(data)) return null;
  for (const raw of data) {
    const parsed = rowSchema.safeParse(raw);
    if (!parsed.success) continue;
    const r = parsed.data;
    if (r.material !== "gold" || r.weight !== 1 || !source.match(r)) continue;
    const sane = (n: number) => Number.isFinite(n) && n >= MIN_PRICE && n <= MAX_PRICE;
    if (!sane(r.buybackPrice) || !sane(r.sellPrice) || r.buybackPrice > r.sellPrice) continue;
    return {
      id: source.id,
      label: source.label,
      provider: source.provider,
      product: r.materialType,
      buyback: Math.round(r.buybackPrice),
      sell: Math.round(r.sellPrice),
      date: r.recordedDate,
    };
  }
  return null;
}

/** Nilai aset = harga beli kembali per gram × jumlah gram. */
export function goldValue(price: GoldPrice, grams: number): number {
  return Math.round(price.buyback * grams);
}

/** Disimpan di aset dan tampil di kartu: "Harga beli kembali Antam (Aneka Logam), 17 Des 2026". */
export function goldSourceText(price: GoldPrice): string {
  return `Harga beli kembali ${price.label} (${price.provider}), ${formatTanggal(`${price.date}T12:00:00+07:00`)}`;
}

/** Hanya emas yang dihitung per gram dan sudah punya jumlah. */
export function canSyncGold(h: { assetType: string; unitLabel: string; quantity: number }): boolean {
  return h.assetType === "emas" && h.unitLabel === "gram" && h.quantity > 0;
}
