"use client";

import { useRouter } from "next/navigation";

import type { TransactionFormData } from "@/lib/queries/transaction-form";
import { TransactionForm } from "./transaction-form";

export function TransactionPageForm({ data }: { data: TransactionFormData }) {
  const router = useRouter();
  return (
    <section className="mx-auto w-full max-w-2xl rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md shadow-card md:p-gutter-xl">
      <TransactionForm
        data={data}
        // Halaman ini hanya terbuka lewat alamat langsung/refresh (navigasi di dalam app memakai modal),
        // jadi riwayat browser bisa menuju ke luar app dan notifikasinya hilang.
        onDone={() => router.replace("/")}
      />
    </section>
  );
}
