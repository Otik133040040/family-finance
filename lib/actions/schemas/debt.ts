import { z } from "zod";

import { isFutureDateWIB, isValidDateKey } from "@/lib/dates";
import { amountSchema } from "@/lib/money";

export const PARTY_MAX = 60;
export const DEBT_NOTE_MAX = 200;

const dateKey = z.string().refine(isValidDateKey, "Tanggal tidak valid");
const pastDate = dateKey.refine((d) => !isValidDateKey(d) || !isFutureDateWIB(d), "Tanggal tidak boleh di masa depan");

const details = {
  party: z.string().trim().min(1, "Nama wajib diisi").max(PARTY_MAX, `Nama maksimal ${PARTY_MAX} karakter`),
  dueDate: dateKey.nullable(),
  note: z.string().trim().max(DEBT_NOTE_MAX, "Catatan maksimal 200 karakter"),
};

/** Yang boleh diubah setelah dibuat. */
export const debtDetailsSchema = z.object(details);

export const newDebtSchema = z.object({
  ...details,
  direction: z.enum(["utang", "piutang"]),
  principal: amountSchema,
  date: pastDate,
  walletId: z.uuid().nullable(),
});

export const debtPaymentSchema = z
  .object({
    debtId: z.uuid(),
    amount: amountSchema,
    date: pastDate,
    walletId: z.uuid().nullable(),
    categoryId: z.uuid().nullable(),
    memberId: z.uuid("Pilih anggota"),
  })
  .refine((p) => !p.categoryId || p.walletId, { path: ["walletId"], message: "Pilih dompet untuk pengeluaran ini" });
