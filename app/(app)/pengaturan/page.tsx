import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Pengaturan" };

export default function Page() {
  return <ComingSoon title="Pengaturan" icon="settings" description="Profil, anggota keluarga, dan kategori." />;
}
