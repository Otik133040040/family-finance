/**
 * Semua perhitungan "hari ini" dan "bulan ini" memakai WIB (PRD §4, AGENTS aturan 4).
 * WIB selalu UTC+7 (Indonesia tidak memakai jam musim panas), jadi cukup offset tetap.
 * Ini juga menghindari `new Date()` tanpa argumen yang ditandai Next.js saat prerender.
 */
export const TIME_ZONE = "Asia/Jakarta";
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Bulan dalam format query param `?bulan=YYYY-MM`. */
export type MonthKey = string;

/** Tanggal kalender dalam format `YYYY-MM-DD` (WIB). */
export type DateKey = string;

const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DATE_KEY = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** Komponen tanggal & jam WIB dari sebuah instan. Bulan 1–12. */
export function wibParts(date: Date | number | string) {
  const d = new Date(new Date(date).getTime() + WIB_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

/** Tanggal kalender WIB dari sebuah instan, mis. "2026-12-15". */
export function dateKeyOf(date: Date | number | string = new Date()): DateKey {
  const { year, month, day } = wibParts(date);
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/** Hari ini di WIB. */
export function todayWIB(now: Date = new Date()): DateKey {
  return dateKeyOf(now);
}

/** Bulan (YYYY-MM) dari sebuah instan di WIB. */
export function monthKeyOf(date: Date | number | string = new Date()): MonthKey {
  return dateKeyOf(date).slice(0, 7);
}

export function currentMonthKey(now: Date = new Date()): MonthKey {
  return monthKeyOf(now);
}

export function isValidMonthKey(value: unknown): value is MonthKey {
  return typeof value === "string" && MONTH_KEY.test(value);
}

export function isValidDateKey(value: unknown): value is DateKey {
  if (typeof value !== "string" || !DATE_KEY.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  return probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d;
}

/** Geser bulan: addMonths("2026-12", 1) → "2027-01". */
export function addMonths(key: MonthKey, delta: number): MonthKey {
  const [y, m] = key.split("-").map(Number);
  const index = y * 12 + (m - 1) + delta;
  return `${pad(Math.floor(index / 12), 4)}-${pad((index % 12) + 1)}`;
}

/** Selisih bulan b − a, mis. ("2026-11", "2027-01") → 2. */
export function monthDiff(a: MonthKey, b: MonthKey): number {
  const [ya, ma] = a.split("-").map(Number);
  const [yb, mb] = b.split("-").map(Number);
  return yb * 12 + mb - (ya * 12 + ma);
}

/** Instan UTC untuk tanggal & jam di WIB. */
function wibInstant(y: number, m: number, d: number, hour = 0, minute = 0): Date {
  return new Date(Date.UTC(y, m - 1, d, hour, minute) - WIB_OFFSET_MS);
}

/** Rentang satu bulan WIB sebagai instan UTC: start inklusif, end eksklusif (awal bulan berikutnya). */
export function monthRange(key: MonthKey): { start: Date; end: Date } {
  const [y, m] = key.split("-").map(Number);
  const [ny, nm] = addMonths(key, 1).split("-").map(Number);
  return { start: wibInstant(y, m, 1), end: wibInstant(ny, nm, 1) };
}

/** Tanggal pertama bulan, untuk kolom budgets.month (date). */
export function monthStartDate(key: MonthKey): DateKey {
  return `${key}-01`;
}

/**
 * Bulan terpilih dari query param `?bulan=` (PRD §7.1).
 * Nilai kosong/tidak valid → bulan berjalan WIB. Dibatasi oleh `maxOffset` bulan setelah bulan berjalan:
 * Beranda & Transaksi 0, Anggaran 1.
 */
export function parseMonthParam(
  value: string | string[] | undefined,
  options: { maxOffset?: number; now?: Date } = {},
): MonthKey {
  const current = currentMonthKey(options.now);
  const raw = Array.isArray(value) ? value[0] : value;
  if (!isValidMonthKey(raw)) return current;
  const max = addMonths(current, options.maxOffset ?? 0);
  return monthDiff(raw, max) < 0 ? max : raw;
}

/** Apakah tanggal kalender (YYYY-MM-DD) setelah hari ini WIB. */
export function isFutureDateWIB(date: DateKey, now: Date = new Date()): boolean {
  return date > todayWIB(now);
}

/**
 * Waktu transaksi dari tanggal yang dipilih di form (PRD §7.1):
 * hari ini → jam sekarang; tanggal lain → pukul 12:00 WIB.
 */
export function resolveOccurredAt(date: DateKey, now: Date = new Date()): Date {
  if (date === todayWIB(now)) return new Date(now.getTime());
  const [y, m, d] = date.split("-").map(Number);
  return wibInstant(y, m, d, 12, 0);
}

/** Daftar `count` bulan yang berakhir di `end` (inklusif), urut lama → baru. Untuk grafik. */
export function monthsBack(end: MonthKey, count: number): MonthKey[] {
  return Array.from({ length: count }, (_, i) => addMonths(end, i - count + 1));
}
