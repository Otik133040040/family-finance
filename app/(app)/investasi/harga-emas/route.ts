import { connection } from "next/server";

import { getGoldPrices } from "@/lib/queries/gold";
import { requireMember } from "@/lib/queries/session";

/** Harga emas hari ini untuk dialog "Perbarui nilai". Wajib login. */
export async function GET() {
  await connection();
  await requireMember();
  return Response.json(await getGoldPrices(), { headers: { "Cache-Control": "private, no-store" } });
}
