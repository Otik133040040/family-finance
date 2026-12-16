# Dompet Keluarga

Aplikasi pencatat keuangan keluarga: transaksi, dompet, anggaran per kategori, dan alokasi gaji.
Satu web app responsif (HP, tablet, desktop). Spesifikasi ada di [PRD.md](PRD.md).

**Stack:** Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4, Supabase (Auth, Postgres
dengan RLS, Storage), Recharts, Vitest.

## Menjalankan di komputer sendiri

1. `npm install`
2. Salin `.env.example` ke `.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL` dan
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Jangan pernah menaruh secret/service_role key di sini.
3. `npm run dev`, lalu buka http://localhost:3000

Untuk proyek Supabase baru (skema, auth, URL redirect), ikuti [docs/SETUP.md](docs/SETUP.md).

## Perintah

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` / `npm start` | Build dan jalankan versi produksi |
| `npm run lint`, `npm run typecheck`, `npm test` | Pemeriksaan sebelum commit |
| `npm run db:push` | Terapkan migrasi ke database |
| `npm run db:types` | Perbarui `lib/database.types.ts` |
| `npm run test:db` | Uji RLS dan integritas (selalu di-rollback) |

Perintah `db:*` dan `test:db` membaca kredensial dari `.env.db.local` (lihat `.env.db.example`).
File itu tidak boleh di-commit.

## Deploy ke Vercel

Hubungkan repo ini ke proyek Vercel, set dua variabel `NEXT_PUBLIC_*` di atas, lalu tambahkan alamat
produksi (beserta `/auth/callback`) di Supabase → Auth → URL Configuration.

## Dokumen

- [AGENTS.md](AGENTS.md): aturan kerja untuk AI agent
- [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md): urutan pengerjaan
- `design/stitch/`: desain referensi
