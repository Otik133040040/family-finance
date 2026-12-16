import "server-only";

import { BACKUP_TABLES, type Backup } from "@/lib/actions/schemas/backup";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "./session";

// Akun, pembuat, dan foto struk tidak ikut: hanya data keuangan.
const OMIT = new Set(["family_id", "user_id", "created_by", "updated_at", "receipt_path"]);

const ORDER: Partial<Record<(typeof BACKUP_TABLES)[number], string[]>> = {
  investment_valuations: ["holding_id", "date"],
  zakat_settings: ["family_id"],
};

/** Semua data keluarga (dibatasi RLS), dibaca bertahap (PostgREST maks 1000 baris). */
export async function buildBackup(now: Date): Promise<Backup> {
  const { family } = await requireMember();
  const supabase = await createClient();
  const size = 1000;

  const tables = {} as Backup["tables"];
  for (const table of BACKUP_TABLES) {
    const rows: Record<string, unknown>[] = [];
    for (let from = 0; ; from += size) {
      let query = supabase.from(table).select("*");
      // Urutan unik supaya pembacaan bertahap tidak melewatkan baris; dua tabel tidak punya kolom id.
      for (const column of ORDER[table] ?? ["id"]) query = query.order(column);
      const { data, error } = await query.range(from, from + size - 1);
      if (error) throw new Error(`Gagal membaca data untuk backup (${table})`);
      rows.push(...data.map((row) => Object.fromEntries(Object.entries(row).filter(([key]) => !OMIT.has(key)))));
      if (data.length < size) break;
    }
    tables[table] = rows;
  }

  return {
    app: "dompet-keluarga",
    version: 1,
    exportedAt: now.toISOString(),
    family: { name: family.name, allocation: family.allocation as Record<string, number> },
    tables,
  };
}
