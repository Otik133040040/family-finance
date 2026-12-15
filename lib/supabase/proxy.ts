import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "@/lib/database.types";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";
import { isGuestOnlyPath, isPublicPath } from "./routes";

/**
 * Me-refresh sesi Supabase di setiap request dan menjaga rute:
 * belum login → /masuk; sudah login di halaman tamu → /.
 * Cek "sudah punya keluarga" dilakukan di layout (app), bukan di sini.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Jangan taruh kode lain di antara createServerClient dan getClaims():
  // getClaims() memvalidasi JWT dan me-refresh token bila perlu.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    if (path === "/masuk" && pathname !== "/") {
      url.searchParams.set("next", pathname + search);
    }
    const redirect = NextResponse.redirect(url);
    // Bawa cookie sesi yang baru di-refresh.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (!isLoggedIn && !isPublicPath(pathname, { dev: process.env.NODE_ENV === "development" })) {
    return redirectTo("/masuk");
  }
  if (isLoggedIn && isGuestOnlyPath(pathname)) {
    return redirectTo("/");
  }

  return response;
}
