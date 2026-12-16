import { z } from "zod";

import { isValidMonthKey } from "@/lib/dates";
import { nonNegativeAmountSchema } from "@/lib/money";

export const budgetMonthSchema = z
  .string()
  .refine(isValidMonthKey, "Bulan tidak valid");

export const saveBudgetsSchema = z.object({
  month: budgetMonthSchema,
  items: z
    .array(
      z.object({
        categoryId: z.uuid("Kategori tidak valid"),
        amount: nonNegativeAmountSchema.nullable(),
      }),
    )
    .min(1, "Tidak ada kategori")
    .max(200)
    .refine(
      (items) => new Set(items.map((i) => i.categoryId)).size === items.length,
      "Kategori ganda",
    ),
});
export type SaveBudgetsInput = z.infer<typeof saveBudgetsSchema>;

const percent = z
  .number({ error: "Persen wajib diisi" })
  .int("Persen harus bilangan bulat")
  .min(0, "Persen minimal 0")
  .max(100, "Persen maksimal 100");

export const allocationSchema = z
  .object({
    kebutuhan: percent,
    tabungan: percent,
    investasi: percent,
    keinginan: percent,
  })
  .refine(
    (a) => a.kebutuhan + a.tabungan + a.investasi + a.keinginan === 100,
    "Total persen alokasi harus 100%",
  );
