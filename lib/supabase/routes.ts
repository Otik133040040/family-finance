/** Rute yang boleh dibuka tanpa login. */
const PUBLIC_PREFIXES = ["/masuk", "/daftar", "/lupa-password", "/reset-password", "/auth"];

/** Rute khusus tamu: user yang sudah login diarahkan ke Beranda. */
const GUEST_ONLY_PREFIXES = ["/masuk", "/daftar", "/lupa-password"];

function matches(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isPublicPath(pathname: string, { dev = false } = {}) {
  if (dev && matches(pathname, "/dev")) return true;
  return PUBLIC_PREFIXES.some((p) => matches(pathname, p));
}

export function isGuestOnlyPath(pathname: string) {
  return GUEST_ONLY_PREFIXES.some((p) => matches(pathname, p));
}

/** Hanya path relatif di situs sendiri (mencegah open redirect lewat ?next=). */
export function safeNextPath(value: string | null | undefined, fallback = "/") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
