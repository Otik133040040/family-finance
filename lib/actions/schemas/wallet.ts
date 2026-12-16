import { z } from "zod";

import { signedAmountSchema } from "@/lib/money";

export const walletSchema = z.object({
  name: z.string().trim().min(1, "Nama dompet wajib diisi").max(40, "Nama dompet maksimal 40 karakter"),
  type: z.enum(["cash", "bank", "ewallet", "savings", "investment"], { error: "Pilih tipe dompet" }),
  openingBalance: signedAmountSchema,
});
export type WalletInput = z.infer<typeof walletSchema>;

export const walletIdSchema = z.uuid("Dompet tidak valid");

export const updateWalletSchema = walletSchema.extend({ id: walletIdSchema });

/** Satu bentuk untuk form tambah dan ubah (`id` hanya ada saat mengubah). */
export const walletFormSchema = walletSchema.extend({ id: walletIdSchema.optional() });
