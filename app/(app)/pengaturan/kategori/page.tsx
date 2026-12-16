import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { CategoryManager } from "@/components/settings/category-manager";
import { isOwner, requireMember } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Kategori" };

export default async function CategoriesPage() {
  const session = await requireMember();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, kind, icon, color, bucket, is_archived")
    .order("sort_order")
    .order("name");
  if (error) throw new Error("Gagal memuat kategori");
  const owner = isOwner(session);

  return (
    <>
      <PageHeader
        title="Kategori"
        description={
          owner
            ? "Kategori pemasukan dan pengeluaran keluarga."
            : "Hanya pemilik yang bisa mengubah kategori."
        }
      />
      <CategoryManager categories={data} canManage={owner} />
    </>
  );
}
