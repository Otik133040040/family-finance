/** Impor transaksi dari CSV (PRD F15). Semua fungsi murni. */
import { isValidDateKey, type DateKey } from "@/lib/dates";

export const MAX_IMPORT_ROWS = 1000;

export const IMPORT_FIELDS = [
  { id: "date", label: "Tanggal", aliases: ["tanggal", "date", "tgl"] },
  { id: "amount", label: "Nominal", aliases: ["nominal", "jumlah", "amount"] },
  { id: "type", label: "Jenis", aliases: ["jenis", "tipe", "type"] },
  { id: "category", label: "Kategori", aliases: ["kategori", "category"] },
  { id: "wallet", label: "Dompet", aliases: ["dompet", "akun", "rekening", "wallet"] },
  { id: "toWallet", label: "Dompet tujuan", aliases: ["dompet tujuan"] },
  { id: "member", label: "Anggota", aliases: ["anggota", "member"] },
  { id: "note", label: "Catatan", aliases: ["catatan", "keterangan", "deskripsi", "note"] },
  { id: "time", label: "Jam", aliases: ["jam", "waktu", "time"] },
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number]["id"];
/** Nomor kolom CSV per isian; -1 = tidak dipakai. */
export type Mapping = Record<ImportField, number>;

/** Pemisah dipilih dari baris pertama: titik koma, koma, atau tab. */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^﻿/, "");
  const head = source.slice(0, source.indexOf("\n") + 1 || source.length);
  const count = (c: string) => head.split(c).length;
  const separator = [";", ",", "\t"].reduce((a, b) => (count(b) > count(a) ? b : a));

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    // Buang petik pengaman rumus yang ditambahkan saat ekspor.
    row.push(cell.trim().replace(/^'(?=[=+\-@])/, ""));
    cell = "";
  };
  const endRow = () => {
    endCell();
    if (row.some((c) => c !== "")) rows.push(row);
    row = [];
  };

  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source[i + 1] === '"') cell += source[++i];
      else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === separator) endCell();
    else if (c === "\n") endRow();
    else if (c !== "\r") cell += c;
  }
  if (cell !== "" || row.length) endRow();
  return rows;
}

export function detectMapping(header: string[]): Mapping {
  const names = header.map((h) => h.toLowerCase().trim());
  return Object.fromEntries(
    IMPORT_FIELDS.map((f) => [f.id, names.findIndex((n) => (f.aliases as readonly string[]).includes(n))]),
  ) as Mapping;
}

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7,
  agu: 8, agt: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12,
};

/** 2026-12-14, 14/12/2026, 14-12-2026, 14 Des 2026, 14 Desember 2026. */
export function parseDate(value: string): DateKey | null {
  const v = value.trim();
  let parts: [year: string, month: number, day: string];
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v))) parts = [m[1], Number(m[2]), m[3]];
  else if ((m = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(v))) parts = [m[3], Number(m[2]), m[1]];
  else if ((m = /^(\d{1,2})[ -]([A-Za-z]{3,})[ -](\d{4})$/.exec(v)))
    parts = [m[3], MONTHS[m[2].slice(0, 3).toLowerCase()] ?? 0, m[1]];
  else return null;
  const [year, month, day] = parts;
  const key = `${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
  return isValidDateKey(key) ? key : null;
}

/** "Rp1.500.000", "-45000", "1.500.000,00", "1,500,000" → Rupiah utuh bertanda. */
export function parseAmount(value: string): number | null {
  let v = value.replace(/rp|idr|\s/gi, "");
  const negative = /^-|^\(.*\)$/.test(v);
  v = v.replace(/^[-+(]|\)$/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(v)) v = v.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(v)) v = v.replace(/,/g, "");
  else if (/^\d+([.,]\d{1,2})?$/.test(v)) v = v.replace(",", ".");
  else return null;
  const n = Math.round(Number(v));
  return negative ? -n : n;
}

/** "10.30" atau "10:30" → "10:30". */
export function parseTime(value: string): string | null {
  const m = /^([01]?\d|2[0-3])[.:]([0-5]\d)$/.exec(value.trim());
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null;
}

export type ImportType = "expense" | "income" | "transfer";

const TYPES: Record<ImportType, string[]> = {
  income: ["pemasukan", "income", "masuk", "kredit"],
  expense: ["pengeluaran", "expense", "keluar", "debit"],
  transfer: ["transfer", "pindah"],
};

type Named = { id: string; name: string };
export type ImportRefs = {
  wallets: Named[];
  members: Named[];
  categories: (Named & { kind: "expense" | "income" })[];
};
/** Dipakai saat kolomnya tidak ada atau selnya kosong. */
export type ImportDefaults = {
  /** "sign": minus = pengeluaran, selain itu pemasukan. */
  type: "expense" | "income" | "sign";
  walletId: string;
  memberId: string;
  expenseCategoryId: string;
  incomeCategoryId: string;
};

export type ImportInput = {
  line: number;
  time: string | null;
  type: ImportType;
  amount: number;
  date: string;
  walletId: string;
  toWalletId?: string;
  categoryId?: string;
  memberId: string;
  note: string;
  receiptPath: null;
};

export type ImportRow = { line: number; cells: string[] } & ({ input: ImportInput } | { error: string });

const find = <T extends Named>(list: T[], name: string) =>
  list.find((x) => x.name.trim().toLowerCase() === name.toLowerCase());

/** Ubah baris CSV (tanpa judul) menjadi transaksi. Nama yang tidak dikenal = baris tidak valid. */
export function buildRows(rows: string[][], mapping: Mapping, refs: ImportRefs, defaults: ImportDefaults): ImportRow[] {
  return rows.map((cells, index): ImportRow => {
    const line = index + 2; // baris 1 = judul kolom
    const get = (field: ImportField) => (mapping[field] >= 0 ? (cells[mapping[field]] ?? "") : "");
    const bad = (error: string): ImportRow => ({ line, cells, error });

    const date = parseDate(get("date"));
    if (!date) return bad(`Tanggal tidak dikenali: "${get("date")}"`);
    const signed = parseAmount(get("amount"));
    if (!signed) return bad(`Nominal tidak valid: "${get("amount")}"`);

    const typeText = get("type").toLowerCase();
    let type: ImportType;
    if (typeText) {
      const found = (Object.keys(TYPES) as ImportType[]).find((k) => TYPES[k].includes(typeText));
      if (!found) return bad(`Jenis tidak dikenali: "${get("type")}"`);
      type = found;
    } else if (defaults.type === "sign") type = signed < 0 ? "expense" : "income";
    else type = defaults.type;

    // Sel kosong → pakai pilihan default; sel terisi → nama harus cocok.
    const pick = (list: Named[], field: ImportField, fallback: string) => {
      const name = get(field);
      return name ? find(list, name)?.id : fallback || undefined;
    };

    const walletId = pick(refs.wallets, "wallet", defaults.walletId);
    if (!walletId) return bad(`Dompet tidak ditemukan: "${get("wallet")}"`);
    const memberId = pick(refs.members, "member", defaults.memberId);
    if (!memberId) return bad(`Anggota tidak ditemukan: "${get("member")}"`);

    const input: ImportInput = {
      line,
      time: parseTime(get("time")),
      type,
      amount: Math.abs(signed),
      date,
      walletId,
      memberId,
      note: get("note"),
      receiptPath: null,
    };

    if (type === "transfer") {
      const toWalletId = pick(refs.wallets, "toWallet", "");
      if (!toWalletId) return bad(`Dompet tujuan tidak ditemukan: "${get("toWallet")}"`);
      return { line, cells, input: { ...input, toWalletId } };
    }

    const categoryId = pick(
      refs.categories.filter((c) => c.kind === type),
      "category",
      type === "expense" ? defaults.expenseCategoryId : defaults.incomeCategoryId,
    );
    if (!categoryId) return bad(`Kategori tidak ditemukan: "${get("category")}"`);
    return { line, cells, input: { ...input, categoryId } };
  });
}
