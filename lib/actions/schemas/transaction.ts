import { z } from "zod";

import { isFutureDateWIB, isValidDateKey } from "@/lib/dates";
import { amountSchema } from "@/lib/money";

export const NOTE_MAX = 200;

const base = {
  amount: amountSchema,
  walletId: z.uuid("Pilih dompet"),
  memberId: z.uuid("Pilih anggota"),
  date: z
    .string()
    .refine(isValidDateKey, "Tanggal tidak valid")
    .refine((d) => !isValidDateKey(d) || !isFutureDateWIB(d), "Tanggal tidak boleh di masa depan"),
  note: z.string().trim().max(NOTE_MAX, "Catatan maksimal 200 karakter"),
  receiptPath: z.string().max(200).nullable(),
};

export const transactionSchema = z
  .discriminatedUnion("type", [
    z.object({ ...base, type: z.literal("expense"), categoryId: z.uuid("Pilih kategori") }),
    z.object({ ...base, type: z.literal("income"), categoryId: z.uuid("Pilih kategori") }),
    z.object({ ...base, type: z.literal("transfer"), toWalletId: z.uuid("Pilih dompet tujuan") }),
  ])
  .superRefine((v, ctx) => {
    if (v.type === "transfer" && v.toWalletId === v.walletId) {
      ctx.addIssue({ code: "custom", path: ["toWalletId"], message: "Dompet tujuan harus berbeda dari dompet asal" });
    }
  });

export type TransactionInput = z.infer<typeof transactionSchema>;
export type TransactionType = TransactionInput["type"];

/** Struk harus berada di folder keluarga sendiri: `{family_id}/nama-file` (PRD §7.1). */
export function isOwnReceiptPath(path: string, familyId: string) {
  const [folder, file, ...rest] = path.split("/");
  return folder === familyId && rest.length === 0 && /^[A-Za-z0-9-]+\.(webp|jpg|png)$/.test(file ?? "");
}
