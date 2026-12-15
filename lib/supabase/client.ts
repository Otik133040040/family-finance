import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/lib/database.types";
import { assertSupabaseEnv, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/** Supabase client untuk Client Component (sesi dari cookie browser). */
export function createClient() {
  assertSupabaseEnv();
  return createBrowserClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
}
