import { z } from "zod";

import { ASSET_TYPES, UNIT_LABELS } from "@/lib/calc/investments";
import { isFutureDateWIB, isValidDateKey } from "@/lib/dates";
import { amountSchema, nonNegativeAmountSchema } from "@/lib/money";

export const HOLDING_NAME_MAX = 60;

const quantity = z
  .number({ error: "Jumlah tidak valid" })
  .min(0, "Jumlah tidak boleh negatif")
  .max(999_999_999_999, "Jumlah terlalu besar");

const pastDate = z
  .string()
  .refine(isValidDateKey, "Tanggal tidak valid")
  .refine((d) => !isValidDateKey(d) || !isFutureDateWIB(d), "Tanggal tidak boleh di masa depan");

const identity = {
  name: z.string().trim().min(1, "Nama wajib diisi").max(HOLDING_NAME_MAX, `Nama maksimal ${HOLDING_NAME_MAX} karakter`),
  assetType: z.enum(ASSET_TYPES, "Pilih jenis"),
  unitLabel: z.enum(UNIT_LABELS, "Pilih satuan"),
};

export const holdingSchema = z.object(identity);

/** Aset yang sudah dimiliki (tidak memotong kas). */
export const newHoldingSchema = z.object({
  ...identity,
  walletId: z.uuid("Pilih dompet investasi"),
  quantity,
  cost: nonNegativeAmountSchema,
  value: nonNegativeAmountSchema,
});

/** Beli/jual. `holdingId` null = beli produk baru (`product` wajib). */
export const tradeSchema = z
  .object({
    holdingId: z.uuid("Pilih aset").nullable(),
    product: z.object({ ...identity, walletId: z.uuid("Pilih dompet investasi") }).nullable(),
    kind: z.enum(["buy", "sell"]),
    amount: amountSchema,
    quantity,
    date: pastDate,
    otherWalletId: z.uuid().nullable(),
  })
  .refine((t) => t.holdingId !== null || (t.kind === "buy" && t.product !== null), {
    path: ["holdingId"],
    message: "Pilih aset",
  });

export const goldSyncSchema = z.object({
  holdingId: z.uuid(),
  sourceId: z.enum(["antam", "ubs", "galeri24"]),
});

export const valueSchema = z.object({
  holdingId: z.uuid(),
  value: nonNegativeAmountSchema,
  date: pastDate,
});
