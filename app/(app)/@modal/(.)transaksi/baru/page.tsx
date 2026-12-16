import { Suspense } from "react";

import { TransactionDialog } from "@/components/transactions/transaction-dialog";
import { getTransactionFormData } from "@/lib/queries/transaction-form";

export default function NewTransactionModal() {
  return (
    <Suspense>
      <Modal />
    </Suspense>
  );
}

async function Modal() {
  return <TransactionDialog data={await getTransactionFormData()} />;
}
