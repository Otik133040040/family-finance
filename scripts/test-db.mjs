// Menjalankan uji SQL di supabase/tests/*.sql terhadap database Supabase (kredensial dari .env.db.local).
// Setiap file berjalan di dalam satu transaksi yang SELALU di-rollback, jadi tidak ada data yang tertinggal.
// Pemakaian: npm run test:db [-- nama-file.sql] [--preload=supabase/migrations/xxxx.sql]
//   --preload menjalankan migrasi yang belum di-push di dalam transaksi uji (ikut di-rollback),
//   sehingga migrasi bisa diuji sebelum diterapkan ke database.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const ENV_FILE = ".env.db.local";
if (!existsSync(ENV_FILE)) {
  console.error(`File ${ENV_FILE} tidak ada. Salin dari .env.db.example lalu isi.`);
  process.exit(1);
}
process.loadEnvFile(ENV_FILE);
const dbUrl = process.env.SUPABASE_DB_URL || process.env.POSTGRES_URL_NON_POOLING;
if (!dbUrl) {
  console.error(`SUPABASE_DB_URL belum diisi di ${ENV_FILE}.`);
  process.exit(1);
}

// Koneksi terenkripsi (TLS). Sertifikat Supabase ditandatangani CA Supabase yang tidak ada di
// trust store Node, jadi verifikasi rantai sertifikat dimatikan untuk skrip uji ini saja.
const url = new URL(dbUrl);
url.search = "";

const dir = join("supabase", "tests");
const args = process.argv.slice(2);
const preload = args.filter((a) => a.startsWith("--preload=")).map((a) => a.slice("--preload=".length));
const only = args.find((a) => !a.startsWith("--"));
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".sql") && (!only || f === only))
  .sort();

let failed = 0;
for (const file of files) {
  const client = new pg.Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: false } });
  const notices = [];
  client.on("notice", (n) => notices.push(n.message));
  await client.connect();
  try {
    await client.query("begin");
    for (const sqlFile of preload) await client.query(readFileSync(sqlFile, "utf8"));
    await client.query(readFileSync(join(dir, file), "utf8"));
    console.log(`✓ ${file}`);
  } catch (error) {
    failed++;
    console.error(`✗ ${file}\n  ${error.message}${error.where ? `\n  di: ${error.where.split("\n")[0]}` : ""}`);
  } finally {
    await client.query("rollback").catch(() => {});
    await client.end();
  }
  for (const n of notices) console.log(`  · ${n}`);
}

if (files.length === 0) console.error("Tidak ada file uji.");
process.exit(failed || files.length === 0 ? 1 : 0);
