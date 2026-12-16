import { z } from "zod";

import { ZAKAT_KINDS } from "@/lib/calc/zakat";
import { isFutureDateWIB, isValidDateKey } from "@/lib/dates";
import { amountSchema } from "@/lib/money";

export const RECIPIENT_MAX = 80;

export const zakatRecordSchema = z
  .object({
    kind: z.enum(ZAKAT_KINDS, "Pilih jenis"),
    amount: amountSchema,
    date: z
      .string()
      .refine(isValidDateKey, "Tanggal tidak valid")
      .refine((d) => !isValidDateKey(d) || !isFutureDateWIB(d), "Tanggal tidak boleh di masa depan"),
    recipient: z.string().trim().max(RECIPIENT_MAX, `Penerima maksimal ${RECIPIENT_MAX} karakter`),
    walletId: z.uuid().nullable(),
    categoryId: z.uuid().nullable(),
    memberId: z.uuid("Pilih anggota"),
  })
  .refine((v) => !v.walletId || v.categoryId, { path: ["categoryId"], message: "Pilih kategori pengeluaran" });

export const zakatSettingsSchema = z.object({
  goldPrice: amountSchema.nullable(),
  fitrahPerPerson: amountSchema.nullable(),
});
