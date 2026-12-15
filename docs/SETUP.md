# Setup dari nol — GitHub, Supabase, Vercel

Waktu: ±45 menit. Semua layanan memakai paket gratis.

## 0. Pasang di laptop
1. **Node.js LTS** terbaru dari https://nodejs.org (cek: `node -v`).
2. **Git** (cek: `git --version`). Atur nama/email: `git config --global user.name "Nama"` dan `git config --global user.email "email@anda"`.
3. **VS Code** + ekstensi: Claude Code (atau GitHub Copilot), Tailwind CSS IntelliSense, ESLint, Prettier.
4. **Supabase CLI**: dipakai lewat `npx supabase ...` (tidak perlu install global).

## 1. Buat proyek Next.js
Sudah dikerjakan di repo ini (Next.js 16, paket `family-finance`). `create-next-app` menolak folder yang sudah berisi file, jadi proyek dibuat di folder sementara lalu disalin ke root repo:
```bash
npx create-next-app@latest family-finance --ts --tailwind --eslint --app --use-npm --no-src-dir --import-alias "@/*" --turbopack --no-react-compiler --skip-install
```
Yang disalin: `app/`, `public/`, `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `next-env.d.ts`. `README.md` dan `.gitignore` milik repo dipertahankan; blok aturan Next.js dari `AGENTS.md` bawaan ditempel di akhir `AGENTS.md` (blok itu ditulis ulang oleh `next dev`).
Lalu `npm install` dan buka foldernya di VS Code: `code .`

## 2. GitHub
1. Buat akun di https://github.com (jika belum).
2. Buat repo baru **private** bernama `dompet-keluarga`, **tanpa** README/.gitignore (sudah dibuat create-next-app).
3. Di terminal VS Code:
```bash
git add .
git commit -m "chore: inisialisasi proyek + PRD"
git branch -M main
git remote add origin https://github.com/<username>/dompet-keluarga.git
git push -u origin main
```

## 3. Supabase
1. Daftar di https://supabase.com → **New project**.
   - Nama: `dompet-keluarga`
   - Database password: buat yang kuat, simpan di password manager.
   - Region: **Southeast Asia (Singapore)** supaya cepat dari Indonesia.
2. **Matikan konfirmasi email** (supaya registrasi langsung aktif):
   Authentication → Sign In / Providers → Email → matikan **Confirm email** → Save.
3. Ambil kunci: Project Settings → API Keys. Catat **Project URL** dan **Publishable key** (`sb_publishable_...`). Jika proyek Anda masih menampilkan "anon key", pakai itu sebagai nilai yang sama.
   **Jangan** menyalin secret key / service_role ke aplikasi.
4. Buat `.env.local` di root proyek (sudah di-ignore git):
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
```
5. Hubungkan CLI dan jalankan migrasi:
```bash
npx supabase login
npx supabase init            # jika ditanya overwrite, jangan timpa folder migrations
npx supabase link --project-ref <project-ref>   # project-ref = bagian xxxx dari URL
npx supabase db push         # menjalankan supabase/migrations/0001_init.sql
```
   Alternatif tanpa CLI: buka SQL Editor di dashboard, tempel isi `0001_init.sql`, Run.
6. Tambahkan script ke `package.json`:
```json
"typecheck": "tsc --noEmit",
"test": "vitest run",
"db:push": "supabase db push",
"db:types": "supabase gen types typescript --linked > lib/database.types.ts"
```
7. **Email reset password**: email bawaan Supabase dibatasi beberapa email per jam. Untuk pemakaian nyata, atur SMTP sendiri (Authentication → Emails → SMTP Settings), mis. dengan Resend.

## 4. Vercel
1. Daftar di https://vercel.com dengan akun GitHub.
2. **Add New → Project** → pilih repo `dompet-keluarga` → Framework: Next.js (otomatis).
3. **Environment Variables**: isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Production, Preview, Development).
4. **Deploy**. Anda mendapat URL seperti `https://dompet-keluarga.vercel.app`.
5. Kembali ke Supabase → Authentication → URL Configuration:
   - **Site URL**: URL Vercel Anda.
   - **Redirect URLs**: tambahkan `http://localhost:3000/**` dan `https://dompet-keluarga*.vercel.app/**` (untuk preview deploy).
6. Sejak sekarang, setiap `git push` ke `main` otomatis deploy ke production; branch lain mendapat preview URL.

## 5. Cek akhir
- `npm run dev` berjalan di http://localhost:3000.
- Tabel `families`, `members`, `wallets`, `categories`, `transactions`, `budgets` terlihat di Supabase → Table Editor, dengan label RLS enabled.
- Deploy Vercel hijau.

Lanjut ke `docs/BUILD_PLAN.md` langkah 1.

## Tips
- Proyek Supabase gratis dijeda jika tidak dipakai ±1 minggu; buka dashboard untuk mengaktifkan lagi.
- Jangan commit `.env.local`.
- Backup: Supabase gratis tidak punya backup harian yang bisa diunduh; fitur Impor & Backup (Tahap 3) menutup ini.
