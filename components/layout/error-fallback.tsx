"use client";

import { useEffect } from "react";

import { ErrorState, errorActionClass } from "./error-state";

export function ErrorFallback({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorState
      icon="cloud_off"
      title="Halaman gagal dimuat"
      message="Ada gangguan saat mengambil data. Periksa koneksi internet, lalu coba lagi."
    >
      <button type="button" onClick={retry} className={`${errorActionClass} bg-light-primary text-light-on-primary`}>
        Coba lagi
      </button>
      {/* Muat ulang penuh: router bisa saja ikut bermasalah. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className={`${errorActionClass} text-light-primary`}>
        Ke Beranda
      </a>
    </ErrorState>
  );
}
