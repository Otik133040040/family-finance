export type NavItem = {
  href: string;
  label: string;
  icon: string;
  /** Halaman yang memakai ?bulan= (link mempertahankan bulan terpilih). */
  monthAware?: boolean;
};

/** Menu sidebar/rail (PRD §5). Pengaturan ditaruh paling bawah. */
export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "Beranda", icon: "home", monthAware: true },
  { href: "/transaksi", label: "Transaksi", icon: "receipt_long", monthAware: true },
  { href: "/anggaran", label: "Anggaran", icon: "pie_chart", monthAware: true },
  { href: "/dompet", label: "Dompet", icon: "account_balance_wallet" },
  { href: "/investasi", label: "Investasi", icon: "trending_up" },
  { href: "/target", label: "Target Tabungan", icon: "savings" },
  { href: "/tagihan", label: "Tagihan", icon: "event_repeat" },
  { href: "/utang", label: "Utang & Piutang", icon: "swap_horizontal_circle" },
  { href: "/zakat", label: "Zakat & Sedekah", icon: "volunteer_activism" },
  { href: "/laporan", label: "Laporan", icon: "bar_chart" },
];

export const SETTINGS_NAV: NavItem = { href: "/pengaturan", label: "Pengaturan", icon: "settings" };

export const ADD_TRANSACTION_HREF = "/transaksi/baru";

/** Batas bulan ke depan per halaman (PRD §7.1): Anggaran boleh +1, lainnya 0. */
export function monthMaxOffset(pathname: string): number | null {
  if (pathname === "/" || pathname.startsWith("/transaksi")) return 0;
  if (pathname.startsWith("/anggaran")) return 1;
  return null; // halaman tanpa pemilih bulan
}

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Tambahkan ?bulan= ke link halaman yang memakai bulan. */
export function withMonth(item: NavItem, month: string | null) {
  return item.monthAware && month ? `${item.href}?bulan=${month}` : item.href;
}
