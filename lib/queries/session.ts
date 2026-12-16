import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import type { Tables } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

export type Member = Tables<"members">;
export type Family = Tables<"families">;

export type Session = {
  userId: string;
  email: string | null;
  /** Nama dari pendaftaran (user_metadata.full_name), untuk default nama tampilan. */
  fullName: string | null;
  /** null = sudah login tapi belum punya keluarga (atau sudah dihapus dari keluarga). */
  member: Member | null;
  family: Family | null;
};

/**
 * Sesi user + baris member + keluarga, di-cache per request.
 * null = belum login. Membaca cookie: panggil di dalam <Suspense>.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const userId = claims.sub;
  const email = typeof claims.email === "string" ? claims.email : null;
  const metadata = claims.user_metadata as Record<string, unknown> | undefined;
  const fullName = typeof metadata?.full_name === "string" ? metadata.full_name : null;

  const { data: member } = await supabase
    .from("members")
    .select("*, family:families(*)")
    .eq("user_id", userId)
    .maybeSingle();

  if (!member) return { userId, email, fullName, member: null, family: null };

  const { family, ...memberRow } = member;
  return { userId, email, fullName, member: memberRow, family: family ?? null };
});

export type MemberSession = Session & { member: Member; family: Family };

function hasFamily(session: Session): session is MemberSession {
  return session.member !== null && session.family !== null;
}

/** Wajib login + punya keluarga. Belum login → /masuk, belum punya keluarga → /onboarding. */
export async function requireMember(): Promise<MemberSession> {
  const session = await getSession();
  if (!session) redirect("/masuk");
  if (!hasFamily(session)) redirect("/onboarding");
  return session;
}

export function isOwner(session: Session | null) {
  return session?.member?.role === "owner";
}

export class ForbiddenError extends Error {
  constructor(message = "Hanya pemilik keluarga yang bisa melakukan ini") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** Untuk Server Action khusus pemilik. RLS tetap menjadi pengaman utama. */
export async function requireOwner(): Promise<MemberSession> {
  const session = await requireMember();
  if (!isOwner(session)) throw new ForbiddenError();
  return session;
}
