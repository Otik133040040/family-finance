import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { TransactionDetailPage } from "@/components/transactions/detail-page";
import { getTransactionWithForm } from "@/lib/queries/transaction-detail";

export const metadata: Metadata = { title: "Detail Transaksi" };

export default async function Page({ params }: PageProps<"/transaksi/[id]">) {
  const { id } = await params;
  const { detail, formData } = await getTransactionWithForm(id);
  return (
    <>
      <PageHeader title="Detail Transaksi" />
      {detail ? (
        <TransactionDetailPage detail={detail} formData={formData} />
      ) : (
        <p className="font-body text-body-md text-light-on-surface-variant">
          Transaksi tidak ditemukan.{" "}
          <Link href="/transaksi" className="text-light-primary underline">
            Kembali ke daftar
          </Link>
        </p>
      )}
    </>
  );
}
