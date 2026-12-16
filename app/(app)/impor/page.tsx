import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { BackupPanel } from "@/components/import/backup-panel";
import { CsvImport } from "@/components/import/csv-import";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { isOwner, requireMember } from "@/lib/queries/session";
import { getTransactionFormData } from "@/lib/queries/transaction-form";

export const metadata: Metadata = { title: "Impor & Backup" };

export default function ImportPage() {
  return (
    <>
      <PageHeader title="Impor & Backup" />
      <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await connection();
  const [session, form] = await Promise.all([requireMember(), getTransactionFormData()]);
  return (
    <div className="grid grid-cols-1 items-start gap-gutter-lg lg:grid-cols-[2fr_1fr]">
      <CsvImport form={form} />
      <BackupPanel owner={isOwner(session)} />
    </div>
  );
}
