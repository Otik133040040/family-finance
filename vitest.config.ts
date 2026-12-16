import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["node_modules/**", ".next/**"],
    // Cache modul di disk kadang basi setelah npm install/berkas tes baru
    // ("Cannot read properties of undefined (reading 'config')"). Tes kita kecil, matikan saja.
    fsModuleCache: false,
  },
});
