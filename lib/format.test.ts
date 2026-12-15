import { describe, expect, it } from "vitest";
import {
  HIDDEN_AMOUNT,
  formatBulan,
  formatBulanPendek,
  formatBulanSumbu,
  formatJam,
  formatJatuhTempo,
  formatPercent,
  formatRupiah,
  formatRupiahCompact,
  formatTanggal,
  formatTanggalPendek,
  formatTanggalRelatif,
} from "@/lib/format";

describe("formatRupiah (PRD §6)", () => {
  it("menulis Rupiah utuh tanpa spasi dengan titik ribuan", () => {
    expect(formatRupiah(1_500_000)).toBe("Rp1.500.000");
    expect(formatRupiah(0)).toBe("Rp0");
    expect(formatRupiah(999)).toBe("Rp999");
    expect(formatRupiah(1000)).toBe("Rp1.000");
    expect(formatRupiah(999_999_999_999)).toBe("Rp999.999.999.999");
  });

  it("memberi tanda sesuai jenis transaksi", () => {
    expect(formatRupiah(8_500_000, { sign: "income" })).toBe("+Rp8.500.000");
    expect(formatRupiah(45_000, { sign: "expense" })).toBe("-Rp45.000");
    expect(formatRupiah(500_000, { sign: "transfer" })).toBe("Rp500.000");
  });

  it("menulis nilai negatif dengan -Rp (mis. sisa bulan ini minus)", () => {
    expect(formatRupiah(-45_000)).toBe("-Rp45.000");
    expect(formatRupiah(-0)).toBe("Rp0");
  });

  it("membuang pecahan karena Rupiah tanpa desimal", () => {
    expect(formatRupiah(1500.9)).toBe("Rp1.500");
  });

  it("menyediakan teks saldo tersembunyi", () => {
    expect(HIDDEN_AMOUNT).toBe("Rp•••••");
  });
});

describe("formatRupiahCompact", () => {
  it("meringkas ke rb, jt, M, T dengan satu desimal koma", () => {
    expect(formatRupiahCompact(18_500_000)).toBe("Rp18,5 jt");
    expect(formatRupiahCompact(11_200_000, { prefix: false })).toBe("11,2 jt");
    expect(formatRupiahCompact(850_000)).toBe("Rp850 rb");
    expect(formatRupiahCompact(1_250_000_000)).toBe("Rp1,3 M");
    expect(formatRupiahCompact(2_000_000_000_000)).toBe("Rp2 T");
  });

  it("membuang ,0 dan menulis nilai kecil utuh", () => {
    expect(formatRupiahCompact(5_000_000)).toBe("Rp5 jt");
    expect(formatRupiahCompact(950)).toBe("Rp950");
    expect(formatRupiahCompact(0)).toBe("Rp0");
  });

  it("naik satuan saat pembulatan mencapai 1.000", () => {
    expect(formatRupiahCompact(999_960)).toBe("Rp1 jt");
    expect(formatRupiahCompact(999_960_000)).toBe("Rp1 M");
  });

  it("mendukung nilai negatif", () => {
    expect(formatRupiahCompact(-2_500_000)).toBe("-Rp2,5 jt");
  });
});

describe("formatPercent", () => {
  it("memakai koma desimal dan membuang ,0", () => {
    expect(formatPercent(4.5)).toBe("4,5%");
    expect(formatPercent(30)).toBe("30%");
    expect(formatPercent(83.333)).toBe("83,3%");
  });

  it("menambah + bila diminta, - untuk negatif", () => {
    expect(formatPercent(4.5, { sign: true })).toBe("+4,5%");
    expect(formatPercent(-2.25, { sign: true })).toBe("-2,3%");
    expect(formatPercent(0, { sign: true })).toBe("0%");
  });

  it("menulis — untuk pembagi nol (PRD §7.1)", () => {
    expect(formatPercent(null)).toBe("—");
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe("—");
    expect(formatPercent(Number.NaN)).toBe("—");
  });
});

describe("format tanggal (WIB)", () => {
  // 14 Des 2026 17:30 UTC = 15 Des 2026 00:30 WIB
  const lateNightUtc = new Date("2026-12-14T17:30:00Z");

  it("menulis 14 Des 2026 di zona Asia/Jakarta", () => {
    expect(formatTanggal(new Date("2026-12-14T05:00:00Z"))).toBe("14 Des 2026");
    expect(formatTanggal(lateNightUtc)).toBe("15 Des 2026");
    expect(formatTanggal("2026-08-17T03:00:00Z")).toBe("17 Agt 2026");
    expect(formatTanggalPendek(lateNightUtc)).toBe("15 Des");
  });

  it("menulis jam WIB", () => {
    expect(formatJam(lateNightUtc)).toBe("00:30");
    expect(formatJam(new Date("2026-12-14T05:00:00Z"))).toBe("12:00");
  });

  it("menulis Hari ini / Kemarin relatif terhadap WIB", () => {
    const now = new Date("2026-12-15T01:00:00Z"); // 15 Des 08:00 WIB
    expect(formatTanggalRelatif(new Date("2026-12-14T17:30:00Z"), now)).toBe("Hari ini");
    expect(formatTanggalRelatif(new Date("2026-12-14T16:30:00Z"), now)).toBe("Kemarin"); // 14 Des 23:30 WIB
    expect(formatTanggalRelatif(new Date("2026-12-12T05:00:00Z"), now)).toBe("12 Des 2026");
  });

  it("menulis jatuh tempo", () => {
    expect(formatJatuhTempo(new Date("2026-12-20T05:00:00Z"))).toBe("Jatuh tempo 20 Des");
  });
});

describe("format bulan", () => {
  it("menulis nama bulan Indonesia", () => {
    expect(formatBulan("2026-12")).toBe("Desember 2026");
    expect(formatBulan("2027-01")).toBe("Januari 2027");
    expect(formatBulanPendek("2026-05")).toBe("Mei 2026");
  });

  it("label sumbu grafik menambah tahun bila berbeda", () => {
    expect(formatBulanSumbu("2026-12", "2026-12")).toBe("Des");
    expect(formatBulanSumbu("2025-12", "2026-05")).toBe("Des 25");
  });
});
