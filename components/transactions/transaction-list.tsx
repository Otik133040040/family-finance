import Link from "next/link";

import { Money } from "@/components/money/money";
import { formatJam, formatTanggal, formatTanggalRelatif } from "@/lib/format";
import { groupByDay, subtitleOf, titleOf, type TransactionItem } from "@/lib/transactions";
import { cn } from "@/lib/utils";
import { TransactionIcon } from "./transaction-icon";

const card = "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest shadow-card";

/** "Hari ini · 14 Des 2026" / "Kemarin · …" / "12 Des 2026". */
function dayLabel(date: string) {
  const noon = `${date}T12:00:00+07:00`;
  const full = formatTanggal(noon);
  const relative = formatTanggalRelatif(noon);
  return relative === full ? full : `${relative} · ${full}`;
}

export function TransactionList({
  items,
  hasMore,
  selectedId,
  hrefFor,
}: {
  items: TransactionItem[];
  hasMore: boolean;
  selectedId?: string;
  hrefFor: (id: string) => string;
}) {
  const groups = groupByDay(items);
  return (
    <>
      {/* HP & tablet: daftar berkelompok per hari */}
      <div className="flex flex-col gap-gutter-lg lg:hidden">
        {groups.map((group, index) => (
          <section key={group.date} aria-label={dayLabel(group.date)}>
            <div className="mb-gutter-sm flex items-center justify-between gap-gutter-md">
              <h2 className="font-headline text-title-sm text-light-on-surface-variant">{dayLabel(group.date)}</h2>
              {/* Hari terakhir bisa terpotong paginasi: totalnya disembunyikan. */}
              {group.hasNet && !(hasMore && index === groups.length - 1) && (
                <Money
                  value={Math.abs(group.net)}
                  sign={group.net < 0 ? "expense" : "income"}
                  className="font-label text-label-md"
                />
              )}
            </div>
            <ul className={cn(card, "flex flex-col divide-y divide-light-outline-variant px-gutter-md")}>
              {group.items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={hrefFor(item.id)}
                    scroll={false}
                    className="flex min-h-14 items-center justify-between gap-gutter-md py-gutter-sm"
                  >
                    <span className="flex min-w-0 items-center gap-gutter-md">
                      <TransactionIcon item={item} />
                      <span className="min-w-0">
                        <span className="block truncate font-headline text-title-sm text-light-on-surface">
                          {titleOf(item)}
                        </span>
                        <span className="block truncate font-body text-body-sm text-light-on-surface-variant">
                          {subtitleOf(item, formatJam(item.occurredAt))}
                        </span>
                      </span>
                    </span>
                    <Money value={item.amount} sign={item.type} className="font-headline text-title-sm" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* Desktop: tabel */}
      <article className={cn(card, "hidden overflow-x-auto p-gutter-lg lg:block")}>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-light-outline-variant text-light-on-surface-variant">
              {["Tanggal", "Keterangan", "Kategori", "Dompet", "Anggota"].map((h) => (
                <th key={h} scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">
                  {h}
                </th>
              ))}
              <th scope="col" className="py-gutter-sm text-right font-label text-label-sm">
                Nominal
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant font-body text-body-sm text-light-on-surface-variant">
            {items.map((item) => (
              <tr
                key={item.id}
                className={cn(
                  "relative hover:bg-light-surface-container-low",
                  item.id === selectedId && "bg-light-primary-container/40",
                )}
              >
                <td className="py-gutter-md pr-gutter-md whitespace-nowrap tabular-nums">
                  {formatTanggal(item.occurredAt)}
                </td>
                <td className="py-gutter-md pr-gutter-md font-headline text-title-sm text-light-on-surface">
                  {/* Link membentang ke seluruh baris. */}
                  <Link href={hrefFor(item.id)} scroll={false} className="after:absolute after:inset-0">
                    {titleOf(item)}
                  </Link>
                </td>
                <td className="py-gutter-md pr-gutter-md">{item.categoryName ?? "Transfer"}</td>
                <td className="py-gutter-md pr-gutter-md">
                  {item.type === "transfer" ? `${item.walletName} → ${item.toWalletName}` : item.walletName}
                </td>
                <td className="py-gutter-md pr-gutter-md">{item.memberName ?? "—"}</td>
                <td className="py-gutter-md text-right">
                  <Money value={item.amount} sign={item.type} className="font-headline text-title-sm" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </article>
    </>
  );
}
