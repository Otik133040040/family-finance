import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { ServiceWorker } from "@/components/layout/service-worker";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

// Ikon Material Symbols (sumbu FILL 0–1) disajikan sendiri dan hanya berisi ikon terpakai (`npm run icons`),
// supaya kecil di jaringan HP. display "block": nama ikon tidak boleh sempat tampil sebagai teks.
const icons = localFont({
  src: "./fonts/material-symbols.woff2",
  variable: "--font-icons",
  weight: "400",
  display: "block",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: {
    default: "Dompet Keluarga",
    template: "%s — Dompet Keluarga",
  },
  description: "Catat pemasukan, pengeluaran, dan anggaran keluarga di satu tempat.",
  // iPhone: dibuka dari layar utama tampil layar penuh.
  appleWebApp: { capable: true, title: "Dompet", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0F9D8A",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} ${icons.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
