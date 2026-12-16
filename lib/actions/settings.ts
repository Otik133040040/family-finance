"use server";

import { revalidatePath } from "next/cache";

import {
  authErrorMessage,
  dbErrorMessage,
  fail,
  fromZodError,
  ok,
  type ActionResult,
} from "@/lib/errors";
import { getSession, isOwner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { resetPasswordSchema } from "./schemas/auth";
import {
  categorySchema,
  familyNameSchema,
  idSchema,
  memberSchema,
  profileSchema,
} from "./schemas/settings";

const NOT_SIGNED_IN = "Sesi sudah berakhir. Silakan masuk lagi";
const OWNER_ONLY = "Hanya pemilik keluarga yang bisa melakukan ini";
const NOT_FOUND = "Data tidak ditemukan";

/** family_id & member selalu dari sesi; RLS dan hak kolom database tetap pengaman utama. */
async function context() {
  const session = await getSession();
  if (!session?.family || !session.member) return null;
  return {
    supabase: await createClient(),
    familyId: session.family.id,
    memberId: session.member.id,
    owner: isOwner(session),
  };
}

type Context = NonNullable<Awaited<ReturnType<typeof context>>>;

async function ownerOnly(
  run: (ctx: Context) => Promise<ActionResult>,
): Promise<ActionResult> {
  const ctx = await context();
  if (!ctx) return fail(NOT_SIGNED_IN);
  if (!ctx.owner) return fail(OWNER_ONLY);
  return run(ctx);
}

function done(): ActionResult {
  revalidatePath("/", "layout");
  return ok();
}

/** Hasil update/delete `.select("id")`: 0 baris berarti bukan milik keluarga ini. */
function fromRows({
  data,
  error,
}: {
  data: unknown[] | null;
  error: unknown;
}): ActionResult {
  if (error) return fail(dbErrorMessage(error));
  return data?.length ? done() : fail(NOT_FOUND);
}

export async function updateProfile(input: unknown): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await context();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const { displayName, avatarColor } = parsed.data;
  return fromRows(
    await ctx.supabase
      .from("members")
      .update({ display_name: displayName, avatar_color: avatarColor })
      .eq("id", ctx.memberId)
      .select("id"),
  );
}

export async function changePassword(input: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const ctx = await context();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const { error } = await ctx.supabase.auth.updateUser({
    password: parsed.data.password,
  });
  return error ? fail(authErrorMessage(error)) : ok();
}

export async function updateFamilyName(input: unknown): Promise<ActionResult> {
  const parsed = familyNameSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  return ownerOnly(async (ctx) =>
    fromRows(
      await ctx.supabase
        .from("families")
        .update({ name: parsed.data.familyName })
        .eq("id", ctx.familyId)
        .select("id"),
    ),
  );
}

export async function regenerateInviteCode(): Promise<ActionResult> {
  return ownerOnly(async (ctx) => {
    const { error } = await ctx.supabase.rpc("regenerate_invite_code");
    return error ? fail(dbErrorMessage(error)) : done();
  });
}

/** Tanpa `id`: tambah anggota tanpa login. Dengan `id`: ubah nama/warna anggota. */
export async function saveMember(input: unknown): Promise<ActionResult> {
  const parsed = memberSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const { id, displayName, avatarColor } = parsed.data;
  const values = { display_name: displayName, avatar_color: avatarColor };
  return ownerOnly(async (ctx) => {
    if (id)
      return fromRows(
        await ctx.supabase
          .from("members")
          .update(values)
          .eq("id", id)
          .select("id"),
      );
    const { error } = await ctx.supabase
      .from("members")
      .insert({ family_id: ctx.familyId, ...values });
    return error ? fail(dbErrorMessage(error)) : done();
  });
}

export async function deleteMember(id: unknown): Promise<ActionResult> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return fail(NOT_FOUND);
  return ownerOnly(async (ctx) => {
    if (parsed.data === ctx.memberId)
      return fail("Pemilik tidak bisa menghapus dirinya sendiri");
    // Anggota yang punya transaksi ditolak FK (on delete restrict) → pesan dari dbErrorMessage.
    return fromRows(
      await ctx.supabase
        .from("members")
        .delete()
        .eq("id", parsed.data)
        .select("id"),
    );
  });
}

export async function saveCategory(input: unknown): Promise<ActionResult> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const { id, ...values } = parsed.data;
  return ownerOnly(async (ctx) => {
    // Jenis yang sudah dipakai ditolak trigger lock_category_kind.
    if (id)
      return fromRows(
        await ctx.supabase
          .from("categories")
          .update(values)
          .eq("id", id)
          .select("id"),
      );
    const { data: last } = await ctx.supabase
      .from("categories")
      .select("sort_order")
      .eq("kind", values.kind)
      .lt("sort_order", 99) // "Lainnya" tetap paling bawah
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await ctx.supabase
      .from("categories")
      .insert({
        family_id: ctx.familyId,
        ...values,
        sort_order: Math.min((last?.sort_order ?? 0) + 1, 98),
      });
    return error ? fail(dbErrorMessage(error)) : done();
  });
}

export async function setCategoryArchived(
  id: unknown,
  archived: unknown,
): Promise<ActionResult> {
  const parsed = idSchema.safeParse(id);
  if (!parsed.success || typeof archived !== "boolean") return fail(NOT_FOUND);
  return ownerOnly(async (ctx) => {
    if (archived) {
      // Form transaksi butuh minimal satu kategori aktif per jenis.
      const { data: target } = await ctx.supabase
        .from("categories")
        .select("kind")
        .eq("id", parsed.data)
        .maybeSingle();
      if (!target) return fail(NOT_FOUND);
      const { count, error } = await ctx.supabase
        .from("categories")
        .select("id", { count: "exact", head: true })
        .eq("kind", target.kind)
        .eq("is_archived", false)
        .neq("id", parsed.data);
      if (error) return fail(dbErrorMessage(error));
      if (!count) return fail("Minimal satu kategori aktif untuk tiap jenis");
    }
    return fromRows(
      await ctx.supabase
        .from("categories")
        .update({ is_archived: archived })
        .eq("id", parsed.data)
        .select("id"),
    );
  });
}
