import type { Month } from "date-fns";
import { id } from "date-fns/locale";
import { dateKeyOf, todayWIB, wibParts, type MonthKey } from "@/lib/dates";

const monthShort = (month: number) => id.localize.month((month - 1) as Month, { width: "abbreviated" });
const monthLong = (month: number) => id.localize.month((month - 1) as Month, { width: "wide" });
const pad2 = (n: number) => String(n).padStart(2, "0");

/** Tanda nominal sesuai jenis transaksi (PRD §6): income "+", expense "-", transfer tanpa tanda. */
export type AmountSign = "income" | "expense" | "transfer";

/** Pengganti nominal saat saldo disembunyikan (F6). */
export const HIDDEN_AMOUNT = "Rp•••••";

function groupThousands(value: number): string {
  return Math.trunc(Math.abs(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * Format Rupiah utuh: Rp1.500.000, +Rp8.500.000, -Rp45.000 (tanpa spasi, titik ribuan, tanpa desimal).
 * Dengan `sign`, nominal dianggap besaran (nilai mutlak) dan tandanya dari jenis transaksi.
 * Tanpa `sign`, nilai negatif ditulis -Rp….
 */
export function formatRupiah(value: number, options: { sign?: AmountSign } = {}): string {
  const body = `Rp${groupThousands(value)}`;
  if (options.sign === "income") return `+${body}`;
  if (options.sign === "expense") return `-${body}`;
  if (options.sign === "transfer") return body;
  return value < 0 && Math.trunc(value) !== 0 ? `-${body}` : body;
}

const COMPACT_UNITS = [
  { value: 1e12, suffix: "T" },
  { value: 1e9, suffix: "M" },
  { value: 1e6, suffix: "jt" },
  { value: 1e3, suffix: "rb" },
] as const;

function formatDecimal(value: number, decimals: number): string {
  const fixed = value.toFixed(decimals);
  const [int, frac] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return frac && Number(frac) !== 0 ? `${grouped},${frac.replace(/0+$/, "")}` : grouped;
}

/**
 * Format ringkas: Rp18,5 jt, Rp850 rb, Rp1,2 M, Rp2 T. Nilai < 1.000 ditulis utuh.
 * `prefix: false` → "18,5 jt" (label sumbu grafik).
 */
export function formatRupiahCompact(value: number, options: { prefix?: boolean } = {}): string {
  const prefix = options.prefix === false ? "" : "Rp";
  const negative = value < 0;
  const abs = Math.abs(value);

  let text = `${prefix}${groupThousands(abs)}`;
  for (let i = COMPACT_UNITS.length - 1; i >= 0; i--) {
    const unit = COMPACT_UNITS[i];
    if (abs < unit.value) break;
    let scaled = Math.round((abs / unit.value) * 10) / 10;
    let suffix: string = unit.suffix;
    // 999.960 → "1.000 rb" seharusnya naik satuan menjadi "1 jt".
    if (scaled >= 1000 && i > 0) {
      scaled = Math.round((abs / COMPACT_UNITS[i - 1].value) * 10) / 10;
      suffix = COMPACT_UNITS[i - 1].suffix;
    }
    text = `${prefix}${formatDecimal(scaled, 1)} ${suffix}`;
  }
  return negative ? `-${text}` : text;
}

/** Persen gaya Indonesia: 4,5% / +4,5% / 30%. `null` (mis. pembagi nol) → "—". */
export function formatPercent(
  value: number | null,
  options: { sign?: boolean; decimals?: number } = {},
): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const body = `${formatDecimal(Math.abs(value), options.decimals ?? 1)}%`;
  if (value < 0) return `-${body}`;
  return options.sign && value > 0 ? `+${body}` : body;
}

/** 14 Des 2026 */
export function formatTanggal(date: Date | number | string): string {
  const { year, month, day } = wibParts(date);
  return `${day} ${monthShort(month)} ${year}`;
}

/** 14 Des (tanpa tahun) */
export function formatTanggalPendek(date: Date | number | string): string {
  const { month, day } = wibParts(date);
  return `${day} ${monthShort(month)}`;
}

/** Hari ini / Kemarin / 12 Des 2026 */
export function formatTanggalRelatif(date: Date | number | string, now: Date = new Date()): string {
  const key = dateKeyOf(date);
  const today = todayWIB(now);
  if (key === today) return "Hari ini";
  if (key === dateKeyOf(now.getTime() - 24 * 60 * 60 * 1000)) return "Kemarin";
  return formatTanggal(date);
}

/** 12:30 (WIB) */
export function formatJam(date: Date | number | string): string {
  const { hour, minute } = wibParts(date);
  return `${pad2(hour)}:${pad2(minute)}`;
}

/** Jatuh tempo 20 Des */
export function formatJatuhTempo(date: Date | number | string): string {
  return `Jatuh tempo ${formatTanggalPendek(date)}`;
}

const monthOf = (key: MonthKey) => Number(key.slice(5, 7));

/** Desember 2026 */
export function formatBulan(key: MonthKey): string {
  return `${monthLong(monthOf(key))} ${key.slice(0, 4)}`;
}

/** Des 2026 */
export function formatBulanPendek(key: MonthKey): string {
  return `${monthShort(monthOf(key))} ${key.slice(0, 4)}`;
}

/** Des (label sumbu grafik); tahun ditambahkan bila berbeda dari `reference`. */
export function formatBulanSumbu(key: MonthKey, reference?: MonthKey): string {
  const short = monthShort(monthOf(key));
  return reference && key.slice(0, 4) !== reference.slice(0, 4) ? `${short} ${key.slice(2, 4)}` : short;
}
