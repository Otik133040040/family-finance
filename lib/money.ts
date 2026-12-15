import { z } from "zod";

/** Nominal maksimal (PRD §7.1): Rp999.999.999.999, aman di number JavaScript. Sama dengan check constraint DB. */
export const MAX_AMOUNT = 999_999_999_999;

/** Nominal transaksi/anggaran/target: bilangan bulat Rupiah > 0. */
export const amountSchema = z
  .number({ error: "Nominal wajib diisi" })
  .int("Nominal harus bilangan bulat")
  .positive("Nominal harus lebih dari Rp0")
  .max(MAX_AMOUNT, "Nominal maksimal Rp999.999.999.999");

/** Nominal yang boleh Rp0, mis. anggaran. */
export const nonNegativeAmountSchema = z
  .number({ error: "Nominal wajib diisi" })
  .int("Nominal harus bilangan bulat")
  .min(0, "Nominal tidak boleh negatif")
  .max(MAX_AMOUNT, "Nominal maksimal Rp999.999.999.999");

/** Saldo awal dompet: boleh negatif (mis. kartu kredit), dalam batas yang sama. */
export const signedAmountSchema = z
  .number({ error: "Nominal wajib diisi" })
  .int("Nominal harus bilangan bulat")
  .min(-MAX_AMOUNT, "Nominal minimal -Rp999.999.999.999")
  .max(MAX_AMOUNT, "Nominal maksimal Rp999.999.999.999");

/**
 * Mengubah teks input nominal ("Rp1.500.000", "1500000", "-50.000") menjadi number.
 * Titik dianggap pemisah ribuan; koma/desimal ditolak karena Rupiah tanpa desimal.
 * Mengembalikan null bila kosong atau tidak valid.
 */
export function parseAmountInput(text: string, options: { allowNegative?: boolean } = {}): number | null {
  const trimmed = text.trim().replace(/^Rp\s?/i, "").replace(/\s/g, "");
  if (trimmed === "" || trimmed === "-") return null;

  const negative = trimmed.startsWith("-");
  if (negative && !options.allowNegative) return null;

  const body = negative ? trimmed.slice(1) : trimmed;
  if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(body)) return null;

  const value = Number(body.replace(/\./g, ""));
  if (!Number.isSafeInteger(value)) return null;
  return negative ? -value : value;
}
