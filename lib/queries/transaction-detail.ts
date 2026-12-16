import "server-only";

import { getTransactionFormData } from "./transaction-form";
import { getTransaction } from "./transactions";

/** Detail + data form ubah (hanya bila user berhak mengubah). */
export async function getTransactionWithForm(id: string | undefined) {
  const detail = id ? await getTransaction(id) : null;
  const formData = detail?.canEdit
    ? await getTransactionFormData([detail.values.walletId, detail.values.toWalletId, detail.values.categoryId])
    : null;
  return { detail, formData };
}
