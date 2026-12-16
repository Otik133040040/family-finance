"use client";

import { useRouter } from "next/navigation";

import type { TransactionFormData } from "@/lib/queries/transaction-form";
import { TransactionDetailView, type Detail } from "./transaction-detail";

export function TransactionDetailPage({ detail, formData }: { detail: Detail; formData: TransactionFormData | null }) {
  const router = useRouter();
  return (
    <section className="mx-auto w-full max-w-lg rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-card">
      <TransactionDetailView
        key={detail.id}
        detail={detail}
        formData={formData}
        onDeleted={() => router.replace("/transaksi")}
      />
    </section>
  );
}
