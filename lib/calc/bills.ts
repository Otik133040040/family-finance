/** Jatuh tempo tagihan (PRD F11). Semua tanggal berupa DateKey WIB "YYYY-MM-DD". */
import { addMonths, type DateKey } from "@/lib/dates";

export type Recurrence = "monthly" | "yearly" | "once";

/** Tanggal ke-`day` di bulan itu; dibatasi ke hari terakhir bulan (31 → 28/29 Februari). */
function dayInMonth(month: string, day: number): DateKey {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${month}-${String(Math.min(day, last)).padStart(2, "0")}`;
}

/**
 * Jatuh tempo setelah dibayar; null = tagihan sekali bayar.
 * `dueDay` disimpan terpisah supaya tanggal 31 tidak "turun" permanen setelah melewati Februari.
 */
export function nextDueDate(current: DateKey, dueDay: number, recurrence: Recurrence): DateKey | null {
  if (recurrence === "once") return null;
  return dayInMonth(addMonths(current.slice(0, 7), recurrence === "monthly" ? 1 : 12), dueDay);
}

/** Selisih hari kalender dari `today` ke `due`; negatif = sudah lewat. */
export function daysUntil(due: DateKey, today: DateKey): number {
  return Math.round((Date.parse(`${due}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

export type BillStatus = "overdue" | "soon" | "later";

export const SOON_DAYS = 3;

export function billStatus(due: DateKey, today: DateKey): BillStatus {
  const days = daysUntil(due, today);
  return days < 0 ? "overdue" : days <= SOON_DAYS ? "soon" : "later";
}
