# Paket PRD — Dompet Keluarga

Isi paket ini disalin ke root repo `dompet-keluarga` sebelum mulai vibe-coding.

| File | Untuk apa |
|---|---|
| `PRD.md` | Spesifikasi produk: peran, fitur per tahap + kriteria penerimaan, model data, rute, design system |
| `AGENTS.md` | Aturan kerja AI agent (Copilot & Claude Code membacanya otomatis) |
| `CLAUDE.md` | Penghubung untuk Claude Code (mengimpor AGENTS.md dan PRD.md) |
| `docs/SETUP.md` | Langkah setup GitHub, Supabase, Vercel dari nol |
| `docs/BUILD_PLAN.md` | 19 langkah pengerjaan, masing-masing dengan prompt siap tempel |
| `supabase/migrations/0001_init.sql` | Skema database Tahap 1 + RLS + fungsi buat/gabung keluarga (sudah diuji di Postgres 16) |
| `design/stitch/` | Desain asli Google Stitch (7 layar HP, 5 layar desktop, design system) |

Mulai dari `docs/SETUP.md`, lalu `docs/BUILD_PLAN.md` langkah 1.
