import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/supabase/routes";

/**
 * Tautan email Supabase (reset password) → tukar `code` menjadi sesi (PKCE), lalu ke `next`.
 * Tautan tidak valid/kedaluwarsa → /lupa-password?error=link.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  return NextResponse.redirect(new URL("/lupa-password?error=link", origin));
}
