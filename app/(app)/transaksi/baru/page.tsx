import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { TransactionPageForm } from "@/components/transactions/transaction-page-form";
import { getTransactionFormData } from "@/lib/queries/transaction-form";

export const metadata: Metadata = { title: "Tambah Transaksi" };

export default async function NewTransactionPage() {
  const data = await getTransactionFormData();
  return (
    <>
      <PageHeader title="Tambah Transaksi" />
      <TransactionPageForm data={data} />
    </>
  );
}
