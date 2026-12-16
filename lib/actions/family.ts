"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { dbErrorMessage, fail, fromZodError, type ActionResult } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { createFamilySchema, INVITE_CODE_NOT_FOUND, joinFamilySchema } from "./schemas/auth";

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/masuk");
  return supabase;
}

export async function createFamily(input: unknown): Promise<ActionResult> {
  const parsed = createFamilySchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const supabase = await requireUser();
  const { error } = await supabase.rpc("create_family", {
    p_family_name: parsed.data.familyName,
    p_display_name: parsed.data.displayName,
  });
  if (error) return fail(dbErrorMessage(error));

  revalidatePath("/", "layout");
  redirect("/");
}

export async function joinFamily(input: unknown): Promise<ActionResult> {
  const parsed = joinFamilySchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const supabase = await requireUser();
  const { data: familyId, error } = await supabase.rpc("join_family", {
    p_invite_code: parsed.data.inviteCode,
    p_display_name: parsed.data.displayName,
  });
  if (error) return fail(dbErrorMessage(error));
  // Kontrak 0002: kode salah → NULL (percobaan tetap tercatat untuk pembatasan).
  if (!familyId) return fail(INVITE_CODE_NOT_FOUND, { inviteCode: [INVITE_CODE_NOT_FOUND] });

  revalidatePath("/", "layout");
  redirect("/");
}
