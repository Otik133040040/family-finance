import { z } from "zod";

export const FORGOT_PASSWORD_SENT = "Jika email terdaftar, tautan reset sudah dikirim";
export const INVITE_CODE_NOT_FOUND = "Kode undangan tidak ditemukan";
export const LINK_EXPIRED = "Tautan sudah tidak berlaku, minta tautan baru";

const email = z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid").max(254);
const password = z.string().min(8, "Password minimal 8 karakter").max(72, "Password maksimal 72 karakter");
export const displayName = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi")
  .max(40, "Nama maksimal 40 karakter");

export const signUpSchema = z.object({ name: displayName, email, password });
export type SignUpInput = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Password wajib diisi").max(72),
  next: z.string().max(2048).optional(),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const forgotPasswordSchema = z.object({ email });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Konfirmasi password tidak sama", path: ["confirm"] });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const createFamilySchema = z.object({
  familyName: z.string().trim().min(1, "Nama keluarga wajib diisi").max(80, "Nama keluarga maksimal 80 karakter"),
  displayName,
});
export type CreateFamilyInput = z.infer<typeof createFamilySchema>;

export const joinFamilySchema = z.object({
  inviteCode: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9]{8}$/, "Kode undangan terdiri dari 8 huruf/angka")),
  displayName,
});
export type JoinFamilyInput = z.input<typeof joinFamilySchema>;
