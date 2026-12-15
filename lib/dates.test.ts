import { describe, expect, it } from "vitest";
import {
  addMonths,
  currentMonthKey,
  dateKeyOf,
  isFutureDateWIB,
  isValidDateKey,
  isValidMonthKey,
  monthDiff,
  monthRange,
  monthStartDate,
  monthsBack,
  parseMonthParam,
  resolveOccurredAt,
  todayWIB,
} from "@/lib/dates";

// 31 Des 2026 17:30 UTC = 1 Jan 2027 00:30 WIB
const newYearWib = new Date("2026-12-31T17:30:00Z");

describe("hari & bulan di WIB", () => {
  it("memakai Asia/Jakarta (UTC+7), bukan UTC", () => {
    expect(todayWIB(newYearWib)).toBe("2027-01-01");
    expect(currentMonthKey(newYearWib)).toBe("2027-01");
    expect(dateKeyOf(new Date("2026-12-31T16:59:59Z"))).toBe("2026-12-31");
  });

  it("memvalidasi format kunci bulan dan tanggal", () => {
    expect(isValidMonthKey("2026-12")).toBe(true);
    expect(isValidMonthKey("2026-13")).toBe(false);
    expect(isValidMonthKey("2026-1")).toBe(false);
    expect(isValidMonthKey(undefined)).toBe(false);
    expect(isValidDateKey("2026-02-28")).toBe(true);
    expect(isValidDateKey("2026-02-29")).toBe(false);
    expect(isValidDateKey("2028-02-29")).toBe(true);
    expect(isValidDateKey("2026-04-31")).toBe(false);
  });
});

describe("aritmetika bulan", () => {
  it("melewati pergantian tahun", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
    expect(addMonths("2026-12", -12)).toBe("2025-12");
    expect(monthDiff("2026-11", "2027-01")).toBe(2);
  });

  it("menyusun daftar bulan untuk grafik", () => {
    expect(monthsBack("2027-02", 4)).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });

  it("memberi rentang bulan WIB sebagai instan UTC (end eksklusif)", () => {
    const { start, end } = monthRange("2026-12");
    expect(start.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(monthStartDate("2026-12")).toBe("2026-12-01");
  });
});

describe("parseMonthParam (?bulan=, PRD §7.1)", () => {
  const now = new Date("2026-12-15T05:00:00Z");

  it("default ke bulan berjalan untuk nilai kosong atau rusak", () => {
    expect(parseMonthParam(undefined, { now })).toBe("2026-12");
    expect(parseMonthParam("abc", { now })).toBe("2026-12");
    expect(parseMonthParam(["2026-10", "2026-11"], { now })).toBe("2026-10");
  });

  it("menerima bulan lalu", () => {
    expect(parseMonthParam("2026-06", { now })).toBe("2026-06");
  });

  it("Beranda/Transaksi tidak bisa melewati bulan berjalan", () => {
    expect(parseMonthParam("2027-01", { now })).toBe("2026-12");
  });

  it("Anggaran boleh sampai satu bulan ke depan", () => {
    expect(parseMonthParam("2027-01", { now, maxOffset: 1 })).toBe("2027-01");
    expect(parseMonthParam("2027-02", { now, maxOffset: 1 })).toBe("2027-01");
  });
});

describe("waktu transaksi (PRD §7.1)", () => {
  const now = new Date("2026-12-15T03:21:09Z"); // 15 Des 10:21 WIB

  it("hari ini memakai jam sekarang", () => {
    expect(resolveOccurredAt("2026-12-15", now).toISOString()).toBe(now.toISOString());
  });

  it("tanggal lain memakai pukul 12:00 WIB", () => {
    expect(resolveOccurredAt("2026-12-14", now).toISOString()).toBe("2026-12-14T05:00:00.000Z");
    expect(resolveOccurredAt("2026-01-01", now).toISOString()).toBe("2026-01-01T05:00:00.000Z");
  });

  it("menolak tanggal masa depan menurut WIB", () => {
    expect(isFutureDateWIB("2026-12-16", now)).toBe(true);
    expect(isFutureDateWIB("2026-12-15", now)).toBe(false);
    // 31 Des 17:30 UTC sudah 1 Jan WIB, jadi 1 Jan bukan masa depan.
    expect(isFutureDateWIB("2027-01-01", newYearWib)).toBe(false);
  });
});
