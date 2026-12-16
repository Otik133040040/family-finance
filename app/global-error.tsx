"use client";

import "./globals.css";

/** Cadangan bila root layout sendiri gagal, jadi tanpa font & komponen dari layout. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="id">
      <body className="flex min-h-dvh flex-col items-center justify-center gap-gutter-md bg-light-background px-page-margin text-center">
        <title>Terjadi kesalahan — Dompet Keluarga</title>
        <h1 className="text-headline-md text-light-on-surface">Aplikasi gagal dimuat</h1>
        <p className="text-body-md text-light-on-surface-variant">Periksa koneksi internet, lalu coba lagi.</p>
        <button
          type="button"
          onClick={retry}
          className="h-11 rounded-md bg-light-primary px-gutter-xl text-label-lg text-light-on-primary"
        >
          Coba lagi
        </button>
      </body>
    </html>
  );
}
