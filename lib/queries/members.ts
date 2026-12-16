import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

/** Anggota keluarga (RLS membatasi ke keluarga sendiri). Pemilik lebih dulu, lalu urutan bergabung. */
export const getFamilyMembers = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("members")
    .select("id, display_name, avatar_color, role, user_id")
    .order("role", { ascending: false })
    .order("created_at", { ascending: true });
  if (error) throw new Error("Gagal memuat anggota keluarga");
  return data;
});
