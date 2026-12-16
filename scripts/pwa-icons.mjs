// Ikon PWA dari app/icon.svg. Jalankan `node scripts/pwa-icons.mjs` bila logo berubah.
import { readFileSync } from "node:fs";

import sharp from "sharp";

const svg = readFileSync("app/icon.svg", "utf8");
// Maskable: latar penuh tanpa sudut membulat (Android memotong sendiri); gambar sudah di dalam area aman.
const maskable = svg.replace(' rx="14"', "");

for (const [source, size, name] of [
  [svg, 192, "icon-192"],
  [svg, 512, "icon-512"],
  [maskable, 512, "icon-maskable-512"],
]) {
  await sharp(Buffer.from(source), { density: (72 * size) / 64 }).resize(size, size).png().toFile(`public/icons/${name}.png`);
}
