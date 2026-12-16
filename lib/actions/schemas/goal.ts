import { z } from "zod";

import { isFutureDateWIB, isValidDateKey } from "@/lib/dates";
import { amountSchema } from "@/lib/money";

export const GOAL_NAME_MAX = 60;

export const GOAL_ICONS = [
  { id: "savings", name: "Tabungan" },
  { id: "school", name: "Pendidikan" },
  { id: "flight", name: "Liburan / Umrah" },
  { id: "home", name: "Rumah" },
  { id: "directions_car", name: "Kendaraan" },
  { id: "family_restroom", name: "Keluarga" },
  { id: "medical_services", name: "Kesehatan" },
  { id: "volunteer_activism", name: "Ibadah / Sosial" },
  { id: "celebration", name: "Acara" },
  { id: "phone_iphone", name: "Barang" },
] as const;

const dateKey = z.string().refine(isValidDateKey, "Tanggal tidak valid");

export const goalSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(GOAL_NAME_MAX, `Nama maksimal ${GOAL_NAME_MAX} karakter`),
  icon: z.enum(GOAL_ICONS.map((i) => i.id), "Pilih ikon"),
  targetAmount: amountSchema,
  targetDate: dateKey,
  walletId: z.uuid().nullable(),
});

export const contributionSchema = z.object({
  goalId: z.uuid(),
  amount: amountSchema,
  date: dateKey.refine((d) => !isValidDateKey(d) || !isFutureDateWIB(d), "Tanggal tidak boleh di masa depan"),
  memberId: z.uuid("Pilih anggota"),
  sourceWalletId: z.uuid().nullable(),
});
