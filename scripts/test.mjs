// Menjalankan Vitest dari path asli di disk. Di Windows, folder kerja `d:\...` (huruf kecil, mis.
// terminal VS Code) membuat Vitest dimuat dua kali: "Cannot read properties of undefined (reading 'config')".
// Pemakaian: node scripts/test.mjs run [filter] | node scripts/test.mjs
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = realpathSync.native(fileURLToPath(new URL("..", import.meta.url)));
const vitest = join(root, "node_modules", "vitest", "vitest.mjs");
const result = spawnSync(process.execPath, [vitest, ...process.argv.slice(2)], { cwd: root, stdio: "inherit" });
process.exit(result.status ?? 1);
