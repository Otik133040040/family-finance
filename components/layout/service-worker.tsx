"use client";

import { useEffect } from "react";

/** Mendaftarkan public/sw.js (halaman "Tidak ada koneksi"). Hanya di build produksi. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
