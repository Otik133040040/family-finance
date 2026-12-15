import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Dompet Keluarga",
    template: "%s — Dompet Keluarga",
  },
  description: "Catat pemasukan, pengeluaran, dan anggaran keluarga di satu tempat.",
};

export const viewport: Viewport = {
  themeColor: "#0F9D8A",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} h-full`}>
      <head>
        {/* Ikon Material Symbols Outlined (sumbu FILL 0–1), sama seperti desain Stitch. */}
        {/* display=block disengaja: nama ikon tidak boleh sempat tampil sebagai teks. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font, @next/next/google-font-display -- font ikon */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,400,0..1,0&display=block"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
