import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { PageHeader } from "@/components/layout/page-header";
import { DetailPanel } from "@/components/transactions/detail-panel";
import { FilterChips, SearchBox } from "@/components/transactions/transaction-filters";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Icon } from "@/components/ui/icon";
import { currentMonthKey, parseMonthParam } from "@/lib/dates";
import { formatBulan } from "@/lib/format";
import { getTransactionWithForm } from "@/lib/queries/transaction-detail";
import { getFilterOptions, listTransactions, parseFilters } from "@/lib/queries/transactions";

export const metadata: Metadata = { title: "Transaksi" };

export default async function TransactionsPage({ searchParams }: PageProps<"/transaksi">) {
  await connection();
  const params = await searchParams;
  const month = parseMonthParam(params.bulan);
  const filters = parseFilters(params, month);
  const selectedId = typeof params.id === "string" ? params.id : undefined;

  const [{ items, hasMore }, options, { detail, formData }] = await Promise.all([
    listTransactions(filters),
    getFilterOptions(),
    getTransactionWithForm(selectedId),
  ]);

  const hrefWith = (key: string, value: string) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string") next.set(k, v);
    next.set(key, value);
    return `/transaksi?${next}`;
  };
  const filtered = Boolean(filters.q || filters.memberId || filters.walletId || filters.categoryId);

  return (
    <>
      <PageHeader title="Transaksi" currentMonth={currentMonthKey()} />
      <SearchBox />
      <FilterChips {...options} />

      <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-gutter-lg lg:col-span-8">
          {items.length ? (
            <TransactionList
              items={items}
              hasMore={hasMore}
              selectedId={detail?.id}
              hrefFor={(id) => hrefWith("id", id)}
            />
          ) : (
            <section className="flex flex-col items-center gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest px-gutter-xl py-section text-center shadow-card">
              <Icon name="receipt_long" className="text-display-lg text-brand-teal" />
              <p className="font-body text-body-md text-light-on-surface-variant">
                {filtered
                  ? "Tidak ada transaksi yang cocok dengan filter."
                  : `Belum ada transaksi di ${formatBulan(month)}.`}
              </p>
              {!filtered && (
                <Link
                  href="/transaksi/baru"
                  className="inline-flex h-11 items-center rounded-md bg-light-primary px-gutter-lg font-label text-label-lg text-light-on-primary"
                >
                  Catat transaksi
                </Link>
              )}
            </section>
          )}
          {hasMore && (
            <Link
              href={hrefWith("halaman", String(filters.page + 1))}
              scroll={false}
              replace
              className="inline-flex h-11 items-center justify-center self-center rounded-md border border-light-outline-variant px-gutter-xl font-label text-label-lg text-light-primary"
            >
              Muat lebih banyak
            </Link>
          )}
        </div>
        <div className="lg:col-span-4 lg:self-stretch">
          <DetailPanel detail={detail} formData={formData} />
        </div>
      </div>
    </>
  );
}
