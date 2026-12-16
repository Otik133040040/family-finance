import { connection } from "next/server";

import { todayWIB } from "@/lib/dates";
import { buildBackup } from "@/lib/queries/backup";

/** Unduh seluruh data keluarga sebagai JSON. Wajib login: dicek requireMember + RLS. */
export async function GET() {
  await connection();
  const now = new Date();
  const backup = await buildBackup(now);

  return new Response(JSON.stringify(backup), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="backup-keluarga-${todayWIB(now)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
