// Unduh ulang font ikon berisi hanya nama di lib/icon-names.json: `npm run icons`.
// Material Symbols berlisensi Apache 2.0.
import { readFile, writeFile } from "node:fs/promises";

const names = JSON.parse(await readFile(new URL("../lib/icon-names.json", import.meta.url), "utf8")).sort();
const url =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,400,0..1,0" +
  `&icon_names=${names.join(",")}&display=block`;
// User agent browser modern supaya dikirim woff2.
const headers = { "user-agent": "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131 Safari/537.36" };

const css = await (await fetch(url, { headers })).text();
const src = css.match(/src: url\((https:[^)]+)\) format\('woff2'\)/)?.[1];
if (!src) throw new Error(`Font tidak ditemukan. Periksa nama ikon.\n${css.slice(0, 500)}`);

const font = Buffer.from(await (await fetch(src, { headers })).arrayBuffer());
await writeFile(new URL("../app/fonts/material-symbols.woff2", import.meta.url), font);
console.log(`${names.length} ikon, ${Math.round(font.length / 1024)} KB`);
