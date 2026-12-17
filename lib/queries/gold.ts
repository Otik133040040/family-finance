import "server-only";

import { GOLD_API, GOLD_SOURCES, pickGoldPrice, type GoldEndpoint, type GoldPrice } from "@/lib/calc/gold";

/** Isi `data` dari satu endpoint, atau null bila gagal/terlalu lama. Tidak ada data keluarga yang dikirim. */
async function load(endpoint: GoldEndpoint): Promise<unknown> {
  try {
    const response = await fetch(`${GOLD_API}/${endpoint}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const json: unknown = await response.json();
    return json && typeof json === "object" && "success" in json && json.success && "data" in json ? json.data : null;
  } catch {
    return null;
  }
}

/** Harga tiap acuan; `failed` berisi nama acuan yang tidak bisa diambil. */
export async function getGoldPrices(): Promise<{ prices: GoldPrice[]; failed: string[] }> {
  const endpoints = [...new Set(GOLD_SOURCES.map((s) => s.endpoint))];
  const loaded = new Map(await Promise.all(endpoints.map(async (e) => [e, await load(e)] as const)));

  const prices: GoldPrice[] = [];
  const failed: string[] = [];
  for (const source of GOLD_SOURCES) {
    const price = pickGoldPrice(source, loaded.get(source.endpoint));
    if (price) prices.push(price);
    else failed.push(source.label);
  }
  return { prices, failed };
}
