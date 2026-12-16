"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { SelectField } from "@/components/forms/form-dialog";
import { Icon } from "@/components/ui/icon";
import { importTransactions, undoImport, type ImportResult } from "@/lib/actions/backup";
import { transactionSchema } from "@/lib/actions/schemas/transaction";
import {
  buildRows,
  detectMapping,
  IMPORT_FIELDS,
  MAX_IMPORT_ROWS,
  parseCsv,
  type ImportDefaults,
  type Mapping,
} from "@/lib/calc/import";
import type { TransactionFormData } from "@/lib/queries/transaction-form";
import { cn } from "@/lib/utils";
import { card, primaryButton, softButton } from "./styles";

const PREVIEW = 20;

export function CsvImport({ form }: { form: TransactionFormData }) {
  const expense = form.categories.filter((c) => c.kind === "expense");
  const income = form.categories.filter((c) => c.kind === "income");
  const fallback = (list: typeof expense) => (list.find((c) => c.name === "Lainnya") ?? list[0])?.id ?? "";

  const [file, setFile] = useState<{ header: string[]; body: string[][] } | null>(null);
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [defaults, setDefaults] = useState<ImportDefaults>({
    type: "expense",
    walletId: form.wallets[0]?.id ?? "",
    memberId: form.memberId,
    expenseCategoryId: fallback(expense),
    incomeCategoryId: fallback(income),
  });
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, startTransition] = useTransition();

  // Skema yang sama dengan server, supaya pratinjau tidak menyebut valid baris yang akan ditolak.
  const rows = (file && mapping ? buildRows(file.body, mapping, form, defaults) : []).map((row) => {
    if (!("input" in row)) return row;
    const check = transactionSchema.safeParse(row.input);
    return check.success ? row : { line: row.line, cells: row.cells, error: check.error.issues[0].message };
  });
  const valid = rows.flatMap((r) => ("input" in r ? [r.input] : []));
  const invalid = rows.flatMap((r) => ("error" in r ? [r] : []));
  const hiddenInvalid = invalid.filter((r) => r.line > PREVIEW + 1);

  async function choose(input: HTMLInputElement) {
    const picked = input.files?.[0];
    input.value = ""; // boleh memilih file yang sama lagi
    if (!picked) return;
    setError(null);
    setResult(null);
    setFile(null);
    if (picked.size > 1_000_000) return setError("File CSV maksimal 1 MB");
    const [header, ...body] = parseCsv(await picked.text());
    if (!header || !body.length) return setError("File kosong atau hanya berisi judul kolom");
    if (body.length > MAX_IMPORT_ROWS) {
      return setError(`Maksimal ${MAX_IMPORT_ROWS} baris per file. Bagi file menjadi beberapa bagian`);
    }
    setFile({ header, body });
    setMapping(detectMapping(header));
  }

  const run = () =>
    startTransition(async () => {
      const response = await importTransactions(valid);
      if (!response.ok) return setError(response.error);
      setError(null);
      setResult(response.data);
      setFile(null);
      toast.success(`${response.data.ids.length} transaksi diimpor`);
    });

  const undo = () =>
    startTransition(async () => {
      const response = await undoImport(result!.ids);
      if (!response.ok) return setError(response.error);
      setResult(null);
      toast.success("Impor dibatalkan");
    });

  const select = (label: string, key: keyof ImportDefaults, options: { id: string; name: string }[]) => (
    <SelectField
      label={label}
      value={defaults[key]}
      options={options}
      onChange={(v) => setDefaults({ ...defaults, [key]: v })}
    />
  );
  const columns = file?.header.map((name, i) => ({ id: String(i), name: name || `Kolom ${i + 1}` })) ?? [];

  return (
    <section aria-labelledby="impor-title" className={card}>
      <h2 id="impor-title" className="font-headline text-title-lg text-light-on-surface">
        Impor transaksi dari CSV
      </h2>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        Baris pertama berisi judul kolom. Minimal kolom tanggal (contoh 14/12/2026) dan nominal. Nama dompet, kategori, dan
        anggota harus sama dengan yang ada di aplikasi.
      </p>
      <label className={cn(softButton, "cursor-pointer self-start focus-within:ring-2 focus-within:ring-brand-teal")}>
        <Icon name="cloud_upload" className="text-title-md" /> Pilih file CSV
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => choose(e.target)} />
      </label>

      {error && (
        <p role="alert" className="font-body text-body-sm text-expense">
          {error}
        </p>
      )}

      {file && mapping && (
        <>
          <h3 className="font-label text-label-lg text-light-on-surface">Cocokkan kolom</h3>
          <div className="grid grid-cols-2 gap-gutter-md md:grid-cols-3">
            {IMPORT_FIELDS.map((f) => (
              <SelectField
                key={f.id}
                label={f.label}
                value={mapping[f.id] < 0 ? "" : String(mapping[f.id])}
                placeholder="(tidak ada)"
                options={columns}
                onChange={(v) => setMapping({ ...mapping, [f.id]: v === "" ? -1 : Number(v) })}
              />
            ))}
          </div>

          <h3 className="font-label text-label-lg text-light-on-surface">Jika kolom kosong, pakai</h3>
          <div className="grid grid-cols-2 gap-gutter-md md:grid-cols-3">
            {select("Jenis transaksi", "type", [
              { id: "expense", name: "Pengeluaran" },
              { id: "income", name: "Pemasukan" },
              { id: "sign", name: "Minus = keluar, plus = masuk" },
            ])}
            {select("Dompet asal", "walletId", form.wallets)}
            {select("Anggota keluarga", "memberId", form.members)}
            {select("Kategori pengeluaran", "expenseCategoryId", expense)}
            {select("Kategori pemasukan", "incomeCategoryId", income)}
          </div>

          <h3 className="font-label text-label-lg text-light-on-surface tabular-nums">
            Pratinjau: <span className="text-income">{valid.length} valid</span>
            {invalid.length > 0 && <span className="text-expense">, {invalid.length} tidak valid</span>}
          </h3>
          <div
            className="max-h-96 overflow-auto"
            tabIndex={0}
            role="region"
            aria-label={`Pratinjau ${PREVIEW} baris pertama`}
          >
            <table className="w-full text-left font-body text-body-sm text-light-on-surface">
              <thead className="text-light-on-surface-variant">
                <tr>
                  <th className="p-gutter-xs">Baris</th>
                  <th className="p-gutter-xs">Status</th>
                  {file.header.map((h, i) => (
                    <th key={i} className="p-gutter-xs whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, PREVIEW).map((r) => (
                  <tr key={r.line} className="border-t border-light-outline-variant">
                    <td className="p-gutter-xs tabular-nums">{r.line}</td>
                    <td className={cn("min-w-40 p-gutter-xs", "error" in r ? "text-expense" : "text-income")}>
                      {"error" in r ? r.error : "Valid"}
                    </td>
                    {file.header.map((_, i) => (
                      <td key={i} className="p-gutter-xs whitespace-nowrap tabular-nums">
                        {r.cells[i]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hiddenInvalid.length > 0 && (
            <ul className="max-h-40 overflow-y-auto font-body text-body-sm text-expense">
              {hiddenInvalid.map((r) => (
                <li key={r.line}>
                  Baris {r.line}: {r.error}
                </li>
              ))}
            </ul>
          )}
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Baris tidak valid dilewati. Mengimpor file yang sama dua kali akan menggandakan transaksi.
          </p>
          <div className="flex flex-wrap gap-gutter-md">
            <button type="button" className={primaryButton} disabled={pending || !valid.length} onClick={run}>
              {pending ? "Mengimpor…" : `Impor ${valid.length} transaksi`}
            </button>
            <button type="button" className={softButton} disabled={pending} onClick={() => setFile(null)}>
              Batal
            </button>
          </div>
        </>
      )}

      {result && (
        <div role="status" className="flex flex-col items-start gap-gutter-sm font-body text-body-md text-light-on-surface">
          <p>
            {result.ids.length} transaksi berhasil diimpor
            {result.failed.length > 0 && `, ${result.failed.length} gagal`}.
          </p>
          {result.failed.map((f) => (
            <p key={f.line} className="text-body-sm text-expense">
              Baris {f.line}: {f.message}
            </p>
          ))}
          {result.ids.length > 0 && (
            <button type="button" className={softButton} disabled={pending} onClick={undo}>
              Batalkan impor ini
            </button>
          )}
        </div>
      )}
    </section>
  );
}
