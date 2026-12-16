import { z } from "zod";

import { isFutureDateWIB, isValidDateKey } from "@/lib/dates";
import { amountSchema } from "@/lib/money";

export const BILL_NAME_MAX = 60;
export const RECURRENCES = ["monthly", "yearly", "once"] as const;
export const RECURRENCE_LABELS = { monthly: "Tiap bulan", yearly: "Tiap tahun", once: "Sekali bayar" } as const;

const dateKey = z.string().refine(isValidDateKey, "Tanggal tidak valid");

export const billSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(BILL_NAME_MAX, `Nama maksimal ${BILL_NAME_MAX} karakter`),
  categoryId: z.uuid("Pilih kategori"),
  walletId: z.uuid("Pilih dompet"),
  amount: amountSchema,
  recurrence: z.enum(RECURRENCES, "Pilih pengulangan"),
  nextDueDate: dateKey,
});
export type BillInput = z.infer<typeof billSchema>;

export const payBillSchema = z.object({
  billId: z.uuid(),
  dueDate: dateKey,
  amount: amountSchema,
  walletId: z.uuid("Pilih dompet"),
  categoryId: z.uuid("Pilih kategori"),
  memberId: z.uuid("Pilih anggota"),
  date: dateKey.refine((d) => !isValidDateKey(d) || !isFutureDateWIB(d), "Tanggal tidak boleh di masa depan"),
});
export type PayBillInput = z.infer<typeof payBillSchema>;
