"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { authErrorMessage, fail, fromZodError, ok, type ActionResult } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/supabase/routes";
import {
  FORGOT_PASSWORD_SENT,
  LINK_EXPIRED,
  forgotPasswordSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "./schemas/auth";

export async function signUp(input: unknown): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const { name, email, password } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  });
  if (error) return fail(authErrorMessage(error));
  // Jika "Confirm email" aktif, Supabase menyamarkan email terdaftar sebagai user tanpa identitas.
  if (data.user && data.user.identities?.length === 0) return fail("Email sudah terdaftar");
  if (!data.session) return fail("Pendaftaran berhasil. Cek email untuk mengaktifkan akun, lalu masuk.");

  redirect("/onboarding");
}

export async function signIn(input: unknown): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const { email, password, next } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return fail(authErrorMessage(error));

  const { data: member } = await supabase
    .from("members")
    .select("id")
    .eq("user_id", data.user.id)
    .maybeSingle();

  redirect(member ? safeNextPath(next) : "/onboarding");
}

async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : (h.get("origin") ?? "");
}

export async function requestPasswordReset(input: unknown): Promise<ActionResult<string>> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });
  // Batas kirim email ditampilkan; error lain disamarkan agar tidak membocorkan email terdaftar.
  if (error?.status === 429 || error?.code === "over_email_send_rate_limit") {
    return fail(authErrorMessage(error));
  }
  return ok(FORGOT_PASSWORD_SENT);
}

export async function updatePassword(input: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return fail(LINK_EXPIRED);

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return fail(authErrorMessage(error));

  redirect("/");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}
