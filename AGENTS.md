# AGENTS.md — aturan kerja AI agent untuk Dompet Keluarga

Baca file ini setiap mulai sesi. Spesifikasi lengkap ada di `PRD.md`. Urutan kerja ada di `docs/BUILD_PLAN.md`.

## Proyek
Aplikasi pencatat keuangan keluarga Indonesia. Satu web app responsif (HP < 768px, tablet 768–1023px, desktop ≥ 1024px).
Banyak anggota keluarga, masing-masing login email+password, data digabung per keluarga.

## Stack (jangan ganti tanpa diminta)
- Next.js 16 App Router + TypeScript strict. Gunakan `proxy.ts` (bukan `middleware.ts`) untuk refresh sesi Supabase.
- **Cache Components aktif** (`cacheComponents: true` di `next.config.ts`). Di Server Component, membaca waktu sekarang (`new Date()`, `todayWIB()` tanpa argumen) atau data per-request harus didahului `await io()`/`await connection()` di dalam `<Suspense>`; baca `node_modules/next/dist/docs/` sebelum memakai API Next.js.
- Ikon UI = Material Symbols lewat `<Icon name="…" />` (`components/ui/icon.tsx`). Lucide hanya dipakai di dalam komponen shadcn bawaan.
- Tanggal: `lib/dates.ts` (WIB = UTC+7 tetap) dan `lib/format.ts`; jangan memakai `toLocaleString` atau zona waktu mesin.
- Tailwind CSS v4 (token di `app/globals.css` via `@theme`), shadcn/ui, Material Symbols Outlined, font Inter via `next/font`.
- Supabase: `@supabase/ssr` + `@supabase/supabase-js`. Env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- react-hook-form + zod, date-fns (locale `id`), Recharts, Vitest.
- npm sebagai package manager.

## Struktur folder
```
app/
  (auth)/masuk, daftar, lupa-password, reset-password
  onboarding/
  (app)/layout.tsx          # cek login + keluarga, render AppShell
  (app)/page.tsx            # Beranda
  (app)/transaksi/, anggaran/, dompet/, lainnya/, pengaturan/, investasi/, target/, ...
components/
  ui/                       # shadcn (jangan diedit kecuali perlu)
  layout/                   # AppShell, Sidebar, TopBar, BottomNav, Fab
  money/                    # Money, AmountInput, Keypad
  charts/                   # DonutChart, TrendChart, Sparkline ('use client')
  <fitur>/                  # transactions/, budgets/, wallets/, ...
lib/
  supabase/client.ts, server.ts, proxy.ts
  format.ts                 # formatRupiah, formatRupiahCompact, formatTanggal
  dates.ts                  # batas bulan di Asia/Jakarta
  queries/                  # fungsi baca data (server only)
  actions/                  # Server Actions ('use server') + skema zod
  database.types.ts         # hasil `npm run db:types`, jangan diedit manual
supabase/migrations/        # SQL, satu file per perubahan, jangan ubah file lama
design/stitch/              # desain referensi (HTML Stitch), hanya dibaca
```

## Aturan wajib
1. **Ikuti desain.** Sebelum membuat layar, buka file HTML-nya di `design/stitch/` (lihat tabel rute di PRD §8) dan tiru struktur, kelas Tailwind, ikon, dan teksnya. Ganti data contoh dengan data asli dari Supabase.
2. **Responsif dalam satu komponen halaman.** Pakai breakpoint `md:` (tablet) dan `lg:` (desktop). Jangan membuat rute terpisah untuk mobile dan desktop.
3. **Uang** = `bigint`/`number` Rupiah utuh. Tampilkan hanya lewat `formatRupiah()` → `Rp1.500.000`, `+Rp…` (income), `-Rp…` (expense), tanpa tanda (transfer). Angka selalu `tabular-nums`.
4. **Tanggal** dihitung di zona `Asia/Jakarta`. Format: `14 Des 2026`, `Hari ini`, `Kemarin`.
5. **Teks UI 100% Bahasa Indonesia.** Nama variabel, fungsi, dan file dalam bahasa Inggris.
6. **Keamanan.** Semua akses data lewat Supabase client dengan sesi user (RLS yang menjaga). Jangan pernah memakai secret/service_role key di kode app. Validasi setiap input Server Action dengan zod. Ambil `family_id` dari `my_family_id()`/data member, jangan dari input client.
7. **Database.** Perubahan skema = file migrasi baru di `supabase/migrations/`, lalu `npm run db:types`. Setiap tabel baru wajib `family_id` + RLS seperti di `0001_init.sql`, hak kolom seperti `0002_hardening.sql`, dan uji di `supabase/tests/` (`npm run test:db`).
8. **Baca di Server Component, tulis lewat Server Action** + `revalidatePath`. Komponen interaktif/grafik saja yang `'use client'`.
9. **Warna** pakai token (`text-income`, `bg-expense-container`, `bg-cat-food-bg`, …). Jangan hardcode hex di komponen.
10. Kerjakan **satu langkah dari BUILD_PLAN** per sesi, jalankan `npm run lint && npm run typecheck && npm test` sebelum selesai, lalu commit.

## Perintah
- `npm run dev` — jalankan lokal (http://localhost:3000)
- `npm run lint`, `npm run typecheck`, `npm test`
- `npm run db:push` — `supabase db push --db-url` dengan kredensial dari `.env.db.local` (tanpa `supabase login`/`link`; lihat `.env.db.example`)
- `npm run db:types` — `supabase gen types typescript --remote=<db-url>` → `lib/database.types.ts` (koneksi dari `.env.db.local`, tanpa access token)
- `npm run test:db` — uji RLS/integritas di `supabase/tests/*.sql` terhadap database (selalu di-rollback); `-- --preload=supabase/migrations/<file>.sql` untuk menguji migrasi sebelum di-push
- `npm run tm -- <perintah>` — Task Master (`list`, `next`, `show <id>`, `set-status`)
- `.env.db.local` berisi kunci rahasia khusus CLI: jangan dibaca oleh kode aplikasi dan jangan di-commit.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
