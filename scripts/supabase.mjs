// Menjalankan Supabase CLI dengan kredensial dari .env.db.local (tanpa `supabase login`/`link`).
// Pemakaian: node scripts/supabase.mjs push | types
import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const ENV_FILE = ".env.db.local";
if (!existsSync(ENV_FILE)) {
  console.error(`File ${ENV_FILE} tidak ada. Salin dari .env.db.example lalu isi.`);
  process.exit(1);
}
process.loadEnvFile(ENV_FILE);

// Nama variabel bawaan integrasi Vercel juga diterima, jadi isi env dari Vercel bisa ditempel apa adanya.
const ALIASES = { SUPABASE_DB_URL: ["POSTGRES_URL_NON_POOLING"] };

function need(name) {
  const value = [name, ...(ALIASES[name] ?? [])].map((key) => process.env[key]).find(Boolean);
  if (!value) {
    console.error(`${name} belum diisi di ${ENV_FILE}.`);
    process.exit(1);
  }
  return value;
}

// Jalankan npx lewat node langsung (tanpa shell), supaya argumen berisi password tidak diproses shell.
const npxCli = join(dirname(process.execPath), "node_modules", "npm", "bin", "npx-cli.js");

function supabase(args, options = {}) {
  const [cmd, base] = existsSync(npxCli)
    ? [process.execPath, [npxCli]]
    : ["npx", []];
  const result = spawnSync(cmd, [...base, "-y", "supabase@latest", ...args], {
    encoding: "utf8",
    stdio: options.capture ? ["inherit", "pipe", "inherit"] : "inherit",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
  return result.stdout;
}

const command = process.argv[2];
if (command === "push") {
  supabase(["db", "push", `--remote=${need("SUPABASE_DB_URL")}`, ...process.argv.slice(3)]);
} else if (command === "types") {
  // Langsung dari koneksi database: tidak perlu access token maupun Docker.
  const out = supabase(
    ["gen", "types", "typescript", `--remote=${need("SUPABASE_DB_URL")}`, "--schema", "public"],
    { capture: true },
  );
  writeFileSync("lib/database.types.ts", out);
  // Rapikan supaya diff git mudah dibaca.
  spawnSync(process.execPath, ["node_modules/prettier/bin/prettier.cjs", "--write", "lib/database.types.ts"], {
    stdio: "ignore",
  });
  console.log("lib/database.types.ts diperbarui.");
} else {
  console.error("Pemakaian: node scripts/supabase.mjs push | types");
  process.exit(1);
}
