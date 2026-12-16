import { z } from "zod";

import { BUCKETS } from "@/lib/calc/allocation";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "@/lib/category-options";
import { displayName } from "./auth";

export const AVATAR_COLOR_VALUES = ["teal", ...CATEGORY_COLORS] as const;
const avatarColor = z.enum(AVATAR_COLOR_VALUES, { error: "Pilih warna" });

export const idSchema = z.uuid("Data tidak valid");

/** `id` kosong = tambah anggota tanpa login. */
export const memberSchema = z.object({
  id: idSchema.optional(),
  displayName,
  avatarColor,
});

export const profileSchema = z.object({ displayName, avatarColor });

export const familyNameSchema = z.object({
  familyName: z
    .string()
    .trim()
    .min(1, "Nama keluarga wajib diisi")
    .max(80, "Nama keluarga maksimal 80 karakter"),
});

export const categorySchema = z
  .object({
    id: idSchema.optional(),
    name: z
      .string()
      .trim()
      .min(1, "Nama kategori wajib diisi")
      .max(40, "Nama kategori maksimal 40 karakter"),
    kind: z.enum(["expense", "income"], { error: "Pilih jenis" }),
    icon: z.enum(CATEGORY_ICONS, { error: "Pilih ikon" }),
    /** "" = tanpa warna / tanpa amplop (nilai radio HTML). */
    color: z.enum(["", ...CATEGORY_COLORS]),
    bucket: z.enum(["", ...BUCKETS]),
  })
  .transform((c) => ({
    ...c,
    color: c.color || null,
    bucket: c.kind === "expense" ? c.bucket || null : null,
  }));
