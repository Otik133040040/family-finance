import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Dompet Keluarga",
    short_name: "Dompet",
    description: "Catat pemasukan, pengeluaran, dan anggaran keluarga di satu tempat.",
    lang: "id",
    start_url: "/",
    display: "standalone",
    theme_color: "#0F9D8A",
    background_color: "#F5FBF8",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
