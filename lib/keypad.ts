import { MAX_AMOUNT } from "@/lib/money";

export type KeypadKey = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "000" | "hapus";

export const KEYPAD_KEYS: KeypadKey[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "hapus"];

/** Nominal setelah satu tombol ditekan. Tombol yang akan melewati MAX_AMOUNT diabaikan. */
export function pressKey(amount: number, key: KeypadKey): number {
  if (key === "hapus") return Math.floor(amount / 10);
  const next = Number(`${amount}${key}`);
  return next > MAX_AMOUNT ? amount : next;
}
