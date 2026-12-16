import { connection, type NextRequest } from "next/server";

import { parsePeriod } from "@/lib/calc/report";
import { toCsv } from "@/lib/csv";
import { dateKeyOf } from "@/lib/dates";
import { formatJam } from "@/lib/format";
import { transactionsBetween } from "@/lib/queries/report";

const TYPE_LABELS = { income: "Pemasukan", expense: "Pengeluaran", transfer: "Transfer" };

/** Unduh transaksi periode terpilih. Wajib login: dicek requireMember di query + RLS. */
export async function GET(request: NextRequest) {
  await connection();
  const params = Object.fromEntries(request.nextUrl.searchParams);
  // ?periode=semua = seluruh riwayat (halaman Impor & Backup).
  const period =
    params.periode === "semua"
      ? { key: "semua", start: new Date("1970-01-01T00:00:00Z"), end: new Date("2100-01-01T00:00:00Z") }
      : parsePeriod(params);
  const rows = await transactionsBetween(period.start, period.end);

  const csv = toCsv([
    ["Tanggal", "Jam", "Jenis", "Kategori", "Dompet", "Dompet tujuan", "Anggota", "Nominal", "Catatan"],
    ...rows.map((r) => [
      dateKeyOf(r.occurredAt),
      formatJam(r.occurredAt),
      TYPE_LABELS[r.type],
      r.categoryName ?? "",
      r.walletName,
      r.toWalletName ?? "",
      r.memberName ?? "",
      r.amount,
      r.note ?? "",
    ]),
  ]);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-${period.key}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
