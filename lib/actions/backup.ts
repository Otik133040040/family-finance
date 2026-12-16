"use server";

import { revalidatePath } from "next/cache";
import { gunzipSync } from "node:zlib";

import { z } from "zod";

import { MAX_IMPORT_ROWS } from "@/lib/calc/import";
import type { Json } from "@/lib/database.types";
import { resolveOccurredAt } from "@/lib/dates";
import { dbErrorMessage, fail, ok, type ActionResult } from "@/lib/errors";
import { getSession, isOwner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { backupSchema } from "./schemas/backup";
import { transactionSchema } from "./schemas/transaction";

const EXPIRED = "Sesi sudah berakhir. Silakan masuk lagi";
const lineSchema = z.object({
  line: z.number().int(),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
});

export type ImportResult = { ids: string[]; failed: { line: number; message: string }[] };

/** Setiap baris divalidasi dengan skema yang sama dengan createTransaction. */
export async function importTransactions(input: unknown): Promise<ActionResult<ImportResult>> {
  const list = z.array(z.unknown()).min(1).max(MAX_IMPORT_ROWS).safeParse(input);
  if (!list.success) return fail(`Impor berisi 1 sampai ${MAX_IMPORT_ROWS} baris`);
  const session = await getSession();
  if (!session?.family) return fail(EXPIRED);
  const familyId = session.family.id;
  const supabase = await createClient();

  const failed: ImportResult["failed"] = [];
  const valid = list.data.flatMap((raw) => {
    const meta = lineSchema.safeParse(raw);
    if (!meta.success) return [];
    const { line, time } = meta.data;
    const parsed = transactionSchema.safeParse(raw);
    if (!parsed.success) {
      failed.push({ line, message: parsed.error.issues[0].message });
      return [];
    }
    const v = parsed.data;
    const occurredAt = time ? new Date(`${v.date}T${time}:00+07:00`) : resolveOccurredAt(v.date);
    return [
      {
        line,
        row: {
          family_id: familyId,
          type: v.type,
          amount: v.amount,
          wallet_id: v.walletId,
          to_wallet_id: v.type === "transfer" ? v.toWalletId : null,
          category_id: v.type === "transfer" ? null : v.categoryId,
          member_id: v.memberId,
          note: v.note || null,
          occurred_at: occurredAt.toISOString(),
        },
      },
    ];
  });

  const ids: string[] = [];
  const insert = async (chunk: typeof valid) => {
    const { data, error } = await supabase
      .from("transactions")
      .insert(chunk.map((c) => c.row))
      .select("id");
    if (!error) ids.push(...data.map((d) => d.id));
    return error;
  };
  for (let i = 0; i < valid.length; i += 100) {
    const chunk = valid.slice(i, i + 100);
    if (!(await insert(chunk))) continue;
    // Satu baris yang ditolak membatalkan seluruh kelompok: ulangi satu per satu untuk tahu barisnya.
    for (const item of chunk) {
      const error = await insert([item]);
      if (error) failed.push({ line: item.line, message: dbErrorMessage(error) });
    }
  }

  if (ids.length) revalidatePath("/", "layout");
  return ok({ ids, failed: failed.sort((a, b) => a.line - b.line) });
}

/** Batalkan impor: hapus transaksi yang baru dibuat (RLS: milik sendiri, atau pemilik). */
export async function undoImport(input: unknown): Promise<ActionResult> {
  const ids = z.array(z.uuid()).min(1).max(MAX_IMPORT_ROWS).safeParse(input);
  if (!ids.success) return fail("Tidak ada yang dibatalkan");
  const supabase = await createClient();
  for (let i = 0; i < ids.data.length; i += 100) {
    const { error } = await supabase
      .from("transactions")
      .delete()
      .in("id", ids.data.slice(i, i + 100));
    if (error) return fail(dbErrorMessage(error));
  }
  revalidatePath("/", "layout");
  return ok();
}

const MAX_JSON = 40 * 1024 * 1024;
const NOT_BACKUP = "File ini bukan backup Dompet Keluarga, atau versinya tidak didukung";

/** Pulihkan backup ke keluarga yang masih kosong. Hanya pemilik (dijaga juga oleh restore_backup). */
export async function restoreBackup(form: FormData): Promise<ActionResult> {
  const session = await getSession();
  if (!session?.family) return fail(EXPIRED);
  if (!isOwner(session)) return fail("Hanya pemilik keluarga yang bisa memulihkan backup");

  const file = form.get("file");
  if (!(file instanceof Blob)) return fail("Pilih file backup");
  let json: unknown;
  try {
    let bytes: Buffer = Buffer.from(await file.arrayBuffer());
    // 1f 8b = gzip (dikompres di browser).
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = gunzipSync(bytes, { maxOutputLength: MAX_JSON });
    json = JSON.parse(bytes.toString("utf8"));
  } catch {
    return fail(NOT_BACKUP);
  }
  const backup = backupSchema.safeParse(json);
  if (!backup.success) return fail(NOT_BACKUP);

  const supabase = await createClient();
  const { error } = await supabase.rpc("restore_backup", { p: backup.data as unknown as Json });
  if (error) return fail(dbErrorMessage(error));

  revalidatePath("/", "layout");
  return ok();
}
