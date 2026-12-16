/** Target tabungan (PRD F10, §7). */
import type { DateKey } from "@/lib/dates";

export const SUGGESTION_STEP = 25_000;

/** Bulan penuh dari `today` sampai `target`; 0 bila kurang dari sebulan atau sudah lewat. */
export function monthsLeft(today: DateKey, target: DateKey): number {
  const [y1, m1, d1] = today.split("-").map(Number);
  const [y2, m2, d2] = target.split("-").map(Number);
  return Math.max((y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0), 0);
}

/**
 * Saran nabung per bulan, dibulatkan ke atas ke Rp25.000.
 * Tanggal lewat / < 1 bulan → seluruh kekurangan (`lump`). null = target tercapai.
 */
export function savingSuggestion(
  target: number,
  saved: number,
  today: DateKey,
  targetDate: DateKey,
): { amount: number; lump: boolean } | null {
  const remaining = target - saved;
  if (remaining <= 0) return null;
  const months = monthsLeft(today, targetDate);
  if (months < 1) return { amount: remaining, lump: true };
  return { amount: Math.ceil(remaining / months / SUGGESTION_STEP) * SUGGESTION_STEP, lump: false };
}

/** Persen terkumpul, dibulatkan ke bawah supaya 100% hanya muncul bila benar tercapai; maks 100. */
export function goalPercent(target: number, saved: number): number {
  return target > 0 ? Math.min(Math.floor((saved / target) * 100), 100) : 0;
}
