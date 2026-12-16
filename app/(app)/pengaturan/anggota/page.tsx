import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Anggota Keluarga" };

export default function Page() {
  return <ComingSoon title="Anggota Keluarga" icon="family_restroom" description="Kelola anggota dan kode undangan." />;
}
