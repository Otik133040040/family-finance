import "server-only";

import { z } from "zod";

import { ASSET_TYPE_META, returnPercent } from "@/lib/calc/investments";
import { addMonths, currentMonthKey, dateKeyOf, isValidMonthKey, type MonthKey } from "@/lib/dates";
import { WALLET_TYPE_META } from "@/lib/wallets";
import { getBudgetPage } from "@/lib/queries/budgets";
import { getDashboard } from "@/lib/queries/dashboard";
import { getActiveBills } from "@/lib/queries/bills";
import { getDebts } from "@/lib/queries/debts";
import { getGoals } from "@/lib/queries/goals";
import { getPortfolio } from "@/lib/queries/investments";
import { getFamilyMembers } from "@/lib/queries/members";
import { listTransactions } from "@/lib/queries/transactions";
import { getWallets } from "@/lib/queries/wallets";
import type { ToolDef } from "./providers";

/** Alat baca-saja untuk AI. Semua lewat query yang sama dengan halaman aplikasi (sesi user + RLS). */
const MAX_TRANSACTIONS = 30;

const monthProp = {
  type: "string",
  description: 'Bulan format "YYYY-MM", mis. "2026-12". Kosongkan untuk bulan berjalan.',
};
const monthArgs = z.object({ bulan: z.string().optional() });
const noArgs = z.object({}).passthrough();

/** Bulan dari argumen model: harus valid dan tidak melewati bulan berjalan. */
export function resolveMonth(value: string | undefined, now: Date = new Date()): MonthKey {
  const current = currentMonthKey(now);
  if (value === undefined || value === "") return current;
  if (!isValidMonthKey(value)) throw new Error('Format bulan harus "YYYY-MM"');
  if (value > current) throw new Error("Bulan belum terjadi");
  if (value < addMonths(current, -60)) throw new Error("Bulan terlalu lama");
  return value;
}

const percent = (value: number | null | undefined) => (value == null ? null : Math.round(value * 10) / 10);

const transactionArgs = z.object({
  bulan: z.string().optional(),
  kata: z.string().trim().max(100).optional(),
  jenis: z.enum(["expense", "income", "transfer"]).optional(),
  dompet: z.string().trim().max(100).optional(),
  anggota: z.string().trim().max(100).optional(),
});

const byName = <T extends { id: string }>(rows: T[], name: (row: T) => string, wanted: string | undefined) => {
  if (!wanted) return { id: undefined as string | undefined, missing: false };
  const needle = wanted.toLowerCase();
  const found = rows.find((r) => name(r).toLowerCase() === needle) ?? rows.find((r) => name(r).toLowerCase().includes(needle));
  return { id: found?.id, missing: !found };
};

export function buildTools(): ToolDef[] {
  return [
    {
      name: "ringkasan_bulan",
      description:
        "Ringkasan satu bulan: total pemasukan, pengeluaran, sisa, pengeluaran per kategori (5 teratas + lainnya), kategori yang naik paling tajam dibanding bulan lalu, perubahan kekayaan bersih, dan tren pemasukan/pengeluaran 12 bulan terakhir. Panggil dua kali untuk membandingkan dua bulan.",
      parameters: { type: "object", properties: { bulan: monthProp } },
      run: async (args) => {
        const month = resolveMonth(monthArgs.parse(args).bulan);
        const d = await getDashboard(month);
        return {
          bulan: month,
          pemasukan: d.summary.income,
          pengeluaran: d.summary.expense,
          sisa: d.summary.balance,
          pengeluaranPersenDariPemasukan: d.summary.income > 0 ? percent((d.summary.expense / d.summary.income) * 100) : null,
          pengeluaranPerKategori: d.spending.slices.map((s) => ({ kategori: s.name, jumlah: s.amount, persen: percent(s.percent) })),
          kenaikanTerbesarDibandingBulanLalu: d.insight ? { kategori: d.insight.name, persenNaik: percent(d.insight.percent) } : null,
          kekayaanBersih: { nilai: d.netWorth.value, perubahanDariBulanLalu: d.netWorth.change.amount, persen: percent(d.netWorth.change.percent) },
          trenBulanan: d.trend.map((t) => ({ bulan: t.month, pemasukan: t.income, pengeluaran: t.expense })),
        };
      },
    },
    {
      name: "anggaran_bulan",
      description:
        "Anggaran per kategori untuk satu bulan: batas, terpakai, persen, sisa, dan status (normal / mendekati batas / melebihi). Termasuk kategori tanpa anggaran yang sudah ada pengeluarannya, serta amplop alokasi gaji (kebutuhan/tabungan/investasi/keinginan).",
      parameters: { type: "object", properties: { bulan: monthProp } },
      run: async (args) => {
        const month = resolveMonth(monthArgs.parse(args).bulan);
        const b = await getBudgetPage(month);
        return {
          bulan: month,
          pemasukanBulanIni: b.income,
          kategori: b.rows.map((r) => ({
            kategori: r.name,
            anggaran: r.amount,
            terpakai: r.spent,
            persen: r.status?.percent ?? null,
            sisa: r.status?.remaining ?? null,
            status: r.status ? { normal: "normal", near: "mendekati batas", over: "melebihi batas" }[r.status.level] : "belum ada anggaran",
          })),
          amplopAlokasiGaji: b.envelopes.map((e) => ({ amplop: e.bucket, persen: e.percent, alokasi: e.allocated, terpakai: e.used, sisa: e.remaining })),
        };
      },
    },
    {
      name: "saldo_dompet",
      description: "Saldo semua dompet (tunai, bank, e-wallet, tabungan, investasi) dan total saldo dompet aktif.",
      parameters: { type: "object", properties: {} },
      run: async (args) => {
        noArgs.parse(args);
        const wallets = await getWallets();
        const active = wallets.filter((w) => !w.isArchived);
        return {
          totalSaldoDompetAktif: active.reduce((sum, w) => sum + w.balance, 0),
          dompet: wallets.map((w) => ({ nama: w.name, jenis: WALLET_TYPE_META[w.type].label, saldo: w.balance, diarsipkan: w.isArchived })),
        };
      },
    },
    {
      name: "cari_transaksi",
      description: `Daftar transaksi (maksimal ${MAX_TRANSACTIONS} terbaru) pada satu bulan, bisa disaring dengan kata kunci (mencari di catatan dan nama kategori), jenis, nama dompet, atau nama anggota. Untuk total/jumlah gunakan ringkasan_bulan, bukan menjumlahkan daftar ini.`,
      parameters: {
        type: "object",
        properties: {
          bulan: monthProp,
          kata: { type: "string", description: "Kata di catatan atau nama kategori, mis. makan" },
          jenis: { type: "string", enum: ["expense", "income", "transfer"], description: "expense = pengeluaran, income = pemasukan, transfer = antar dompet" },
          dompet: { type: "string", description: "Nama dompet" },
          anggota: { type: "string", description: "Nama anggota keluarga" },
        },
      },
      run: async (args) => {
        const a = transactionArgs.parse(args);
        const month = resolveMonth(a.bulan);
        const [wallets, members] = await Promise.all([getWallets(), getFamilyMembers()]);
        const wallet = byName(wallets, (w) => w.name, a.dompet);
        const member = byName(members, (m) => m.display_name, a.anggota);
        if (wallet.missing) return { galat: `Dompet "${a.dompet}" tidak ditemukan`, dompetYangAda: wallets.map((w) => w.name) };
        if (member.missing) return { galat: `Anggota "${a.anggota}" tidak ditemukan`, anggotaYangAda: members.map((m) => m.display_name) };

        const { items, hasMore } = await listTransactions({ month, q: a.kata, walletId: wallet.id, memberId: member.id, page: 1 });
        const rows = a.jenis ? items.filter((t) => t.type === a.jenis) : items;
        return {
          bulan: month,
          jumlahDitampilkan: Math.min(rows.length, MAX_TRANSACTIONS),
          adaTransaksiLebihLama: hasMore || rows.length > MAX_TRANSACTIONS,
          transaksi: rows.slice(0, MAX_TRANSACTIONS).map((t) => ({
            tanggal: dateKeyOf(t.occurredAt),
            jenis: t.type,
            jumlah: t.amount,
            kategori: t.categoryName,
            catatan: t.note,
            dompet: t.walletName,
            keDompet: t.toWalletName,
            anggota: t.memberName,
          })),
        };
      },
    },
    {
      name: "investasi",
      description: "Aset investasi: jenis, jumlah, modal, nilai sekarang, untung/rugi, dan dasar nilainya (diisi manual atau dari harga pasar).",
      parameters: { type: "object", properties: {} },
      run: async (args) => {
        noArgs.parse(args);
        const { holdings } = await getPortfolio();
        const value = holdings.reduce((s, h) => s + h.currentValue, 0);
        const cost = holdings.reduce((s, h) => s + h.costBasis, 0);
        return {
          totalNilai: value,
          totalModal: cost,
          untungRugi: value - cost,
          aset: holdings.map((h) => ({
            nama: h.name,
            jenis: ASSET_TYPE_META[h.assetType].label,
            jumlah: h.quantity,
            satuan: h.unitLabel,
            modal: h.costBasis,
            nilaiSekarang: h.currentValue,
            untungRugi: h.currentValue - h.costBasis,
            persen: percent(returnPercent(h.currentValue, h.costBasis)),
            dasarNilai: h.valueSource ?? "diisi manual",
          })),
        };
      },
    },
    {
      name: "target_tabungan",
      description: "Target tabungan: target, terkumpul, tanggal target, dan apakah sudah selesai.",
      parameters: { type: "object", properties: {} },
      run: async (args) => {
        noArgs.parse(args);
        const goals = await getGoals();
        return goals.map((g) => ({ nama: g.name, target: g.targetAmount, terkumpul: g.saved, tanggalTarget: g.targetDate, selesai: g.completed }));
      },
    },
    {
      name: "tagihan",
      description: "Tagihan rutin yang aktif: nominal, jatuh tempo berikutnya, pengulangan, dan statusnya (terlambat / segera / nanti).",
      parameters: { type: "object", properties: {} },
      run: async (args) => {
        noArgs.parse(args);
        const bills = await getActiveBills();
        return bills.map((b) => ({ nama: b.name, nominal: b.amount, jatuhTempo: b.nextDueDate, pengulangan: b.recurrence, status: b.status }));
      },
    },
    {
      name: "utang_piutang",
      description: "Utang (keluarga berutang) dan piutang (orang berutang ke keluarga): pokok, sudah dibayar, sisa, jatuh tempo, status.",
      parameters: { type: "object", properties: {} },
      run: async (args) => {
        noArgs.parse(args);
        const debts = await getDebts();
        return debts.map((d) => ({
          jenis: d.direction,
          pihak: d.party,
          pokok: d.principal,
          dibayar: d.paid,
          sisa: d.remaining,
          jatuhTempo: d.dueDate,
          status: d.status,
        }));
      },
    },
  ];
}
