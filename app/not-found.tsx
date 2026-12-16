import type { Metadata } from "next";
import Link from "next/link";

import { ErrorState, errorActionClass } from "@/components/layout/error-state";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <ErrorState icon="search_off" title="Halaman tidak ditemukan" message="Alamatnya salah atau halamannya sudah dipindah.">
      <Link href="/" className={`${errorActionClass} bg-light-primary text-light-on-primary`}>
        Ke Beranda
      </Link>
    </ErrorState>
  );
}
