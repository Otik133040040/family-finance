import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

import type { Database } from "@/lib/database.types";
import { assertSupabaseEnv, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/**
 * Supabase client untuk Server Component, Server Action, dan Route Handler.
 * Memakai sesi user dari cookie, jadi RLS yang menjaga akses data.
 * Membaca cookie = data per-request: di Server Component panggil di dalam <Suspense>.
 */
export async function createClient() {
  assertSupabaseEnv();
  // Supabase membaca waktu sekarang (masa berlaku token); tandai request-time untuk Cache Components.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Dipanggil dari Server Component (cookie tidak bisa ditulis).
          // Aman diabaikan karena proxy.ts sudah me-refresh sesi.
        }
      },
    },
  });
}

export type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;
