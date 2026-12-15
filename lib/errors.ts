import type { z } from "zod";

/** Pola hasil Server Action. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export function ok(): ActionResult<undefined>;
export function ok<T>(data: T): ActionResult<T>;
export function ok<T>(data?: T): ActionResult<T | undefined> {
  return { ok: true, data };
}

export function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<never> {
  return fieldErrors ? { ok: false, error, fieldErrors } : { ok: false, error };
}

export const GENERIC_ERROR = "Terjadi kesalahan. Coba lagi sebentar lagi.";
export const INVALID_INPUT = "Periksa kembali isian yang ditandai.";

/** Hasil gagal dari validasi zod, dengan pesan per kolom. */
export function fromZodError(error: z.ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? issue.path.join(".") : "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fail(INVALID_INPUT, fieldErrors);
}

type ErrorLike = { code?: string | number; message?: string; details?: string | null; status?: number };

function asErrorLike(err: unknown): ErrorLike {
  if (err && typeof err === "object") return err as ErrorLike;
  if (typeof err === "string") return { message: err };
  return {};
}

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: "Email atau password salah",
  user_already_exists: "Email sudah terdaftar",
  email_exists: "Email sudah terdaftar",
  weak_password: "Password terlalu lemah. Gunakan minimal 8 karakter",
  same_password: "Password baru harus berbeda dari password lama",
  email_address_invalid: "Format email tidak valid",
  validation_failed: "Periksa kembali email dan password",
  over_request_rate_limit: "Terlalu banyak percobaan. Coba lagi beberapa saat lagi",
  over_email_send_rate_limit: "Terlalu banyak email dikirim. Coba lagi beberapa saat lagi",
  signup_disabled: "Pendaftaran sedang ditutup",
  user_banned: "Akun ini diblokir",
  session_expired: "Sesi sudah berakhir. Silakan masuk lagi",
  session_not_found: "Sesi sudah berakhir. Silakan masuk lagi",
  refresh_token_not_found: "Sesi sudah berakhir. Silakan masuk lagi",
  otp_expired: "Tautan sudah tidak berlaku, minta tautan baru",
  flow_state_expired: "Tautan sudah tidak berlaku, minta tautan baru",
  flow_state_not_found: "Tautan sudah tidak berlaku, minta tautan baru",
  bad_code_verifier: "Tautan sudah tidak berlaku, minta tautan baru",
};

/** Error Supabase Auth → pesan Bahasa Indonesia. */
export function authErrorMessage(err: unknown): string {
  const e = asErrorLike(err);
  if (typeof e.code === "string" && AUTH_MESSAGES[e.code]) return AUTH_MESSAGES[e.code];
  const msg = e.message?.toLowerCase() ?? "";
  if (msg.includes("invalid login credentials")) return AUTH_MESSAGES.invalid_credentials;
  if (msg.includes("already registered")) return AUTH_MESSAGES.user_already_exists;
  if (e.status === 429) return AUTH_MESSAGES.over_request_rate_limit;
  return GENERIC_ERROR;
}

/** Pesan khusus per nama constraint (lihat supabase/migrations). */
const CONSTRAINT_MESSAGES: Record<string, string> = {
  transactions_member_id_fkey: "Anggota ini sudah punya transaksi dan tidak bisa dihapus",
  transactions_wallet_id_fkey: "Dompet ini sudah punya transaksi dan tidak bisa dihapus. Arsipkan saja",
  transactions_to_wallet_id_fkey: "Dompet ini sudah punya transaksi dan tidak bisa dihapus. Arsipkan saja",
  transactions_category_id_fkey: "Kategori ini sudah dipakai transaksi dan tidak bisa dihapus. Arsipkan saja",
  budgets_category_id_month_key: "Anggaran kategori ini untuk bulan tersebut sudah ada",
  members_user_id_key: "Anda sudah tergabung dalam keluarga",
  members_one_owner_per_family: "Keluarga hanya boleh punya satu pemilik",
  transactions_amount_max: "Nominal maksimal Rp999.999.999.999",
  budgets_amount_max: "Nominal maksimal Rp999.999.999.999",
  wallets_opening_balance_range: "Saldo awal maksimal Rp999.999.999.999",
  transactions_amount_check: "Nominal harus lebih dari 0",
  budgets_amount_check: "Anggaran tidak boleh negatif",
  transfer_shape: "Transfer wajib punya dompet asal dan tujuan yang berbeda, tanpa kategori",
  families_allocation_valid: "Total persen alokasi harus 100%",
  categories_bucket_expense_only: "Bucket alokasi hanya untuk kategori pengeluaran",
  categories_color_valid: "Warna kategori tidak valid",
  transactions_note_check: "Catatan maksimal 200 karakter",
  families_name_check: "Nama keluarga harus 1–80 karakter",
  members_display_name_check: "Nama harus 1–40 karakter",
  wallets_name_check: "Nama dompet harus 1–40 karakter",
  categories_name_check: "Nama kategori harus 1–40 karakter",
};

const PG_CODE_MESSAGES: Record<string, string> = {
  "23505": "Data ini sudah ada",
  "23503": "Data ini masih dipakai dan tidak bisa dihapus",
  "23514": "Isian tidak memenuhi aturan",
  "23502": "Ada isian wajib yang kosong",
  "22001": "Teks terlalu panjang",
  "42501": "Anda tidak punya akses untuk melakukan ini",
  PGRST116: "Data tidak ditemukan",
  PGRST301: "Sesi sudah berakhir. Silakan masuk lagi",
};

function constraintName(e: ErrorLike): string | undefined {
  const text = `${e.message ?? ""} ${e.details ?? ""}`;
  return /constraint "([^"]+)"/.exec(text)?.[1] ?? /index "([^"]+)"/.exec(text)?.[1];
}

/**
 * Error Postgres/PostgREST → pesan Bahasa Indonesia.
 * `raise exception` dari trigger/RPC (kode P0001) sudah berbahasa Indonesia, jadi diteruskan apa adanya.
 */
export function dbErrorMessage(err: unknown): string {
  const e = asErrorLike(err);
  const code = e.code === undefined ? undefined : String(e.code);

  if (code === "P0001" && e.message) return e.message;

  const name = constraintName(e);
  if (name && CONSTRAINT_MESSAGES[name]) return CONSTRAINT_MESSAGES[name];

  // Pelanggaran RLS saat insert/update muncul sebagai 42501.
  if (code && PG_CODE_MESSAGES[code]) return PG_CODE_MESSAGES[code];
  if (e.message?.includes("row-level security")) return PG_CODE_MESSAGES["42501"];

  return GENERIC_ERROR;
}
