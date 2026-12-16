# Build plan + prompt untuk AI agent

Cara pakai:
1. Kerjakan berurutan. **Satu langkah = satu sesi chat baru** di Claude Code/Copilot (konteks tetap bersih).
2. Tempel prompt langkah itu apa adanya. Agent otomatis membaca `AGENTS.md`/`CLAUDE.md`; prompt menyebut file lain yang perlu dibaca.
3. Setelah agent selesai: jalankan `npm run dev`, cek di browser dengan lebar HP (DevTools → toggle device, 390px), tablet (820px), dan desktop (1440px). Cocokkan dengan centang di bagian "Cek".
4. Jika oke: `git add . && git commit -m "<pesan>" && git push`. Vercel otomatis deploy.
5. Jika ada yang salah, jelaskan ke agent apa yang terlihat (boleh tempel screenshot) dan minta perbaiki.

---

## TAHAP 1 — MVP

### Langkah 1 — Fondasi, token desain, format
```
Baca AGENTS.md, PRD.md bagian 4–6, dan design/stitch/dompet_keluarga_design_system.md.
Siapkan fondasi proyek:
1. Install: @supabase/ssr @supabase/supabase-js zod react-hook-form @hookform/resolvers date-fns recharts sonner, dan dev: vitest.
2. Inisialisasi shadcn/ui, tambahkan komponen: button, input, label, dialog, sheet, select, popover, calendar, tabs, dropdown-menu, sonner, skeleton, progress, avatar, alert-dialog.
3. Pindahkan SEMUA token warna, radius, spacing, dan tipografi dari design system Stitch ke app/globals.css memakai @theme Tailwind v4, dengan nama sama seperti di Stitch (brand-teal, income, expense-container, cat-food-bg, surface-container-lowest, dst.). Petakan juga variabel shadcn (--primary, --background, --radius, dst.) ke token ini.
4. Pasang font Inter lewat next/font dan Material Symbols Outlined; buat komponen <Icon name="restaurant" filled? /> .
5. Buat lib/format.ts: formatRupiah(n, {sign?: 'income'|'expense'|'transfer'}) → "Rp1.500.000" / "+Rp…" / "-Rp…" (titik ribuan, tanpa spasi, tanpa desimal), formatRupiahCompact → "Rp18,5 jt" / "11,2 jt", formatTanggal (14 Des 2026), formatTanggalRelatif (Hari ini / Kemarin / 12 Des 2026), formatJam (12:30). Buat lib/dates.ts dengan awal/akhir bulan di Asia/Jakarta.
6. Tulis tes Vitest untuk semua fungsi di format.ts dan dates.ts.
7. Tambah script typecheck dan test di package.json.
Buat halaman /dev/tokens sementara yang menampilkan semua warna dan contoh teks agar saya bisa cek visual.
```
**Cek:** `/dev/tokens` tampil warna teal/hijau/merah/biru; `npm test` lulus.

### Langkah 1a — Supabase & hardening database (sudah dikerjakan)
- Supabase dibuat lewat integrasi Vercel Marketplace; kredensial CLI di `.env.db.local` (lihat `.env.db.example`), tanpa `supabase login`/`link`.
- `npm run db:push` menerapkan `0001_init.sql` dan `0002_hardening.sql` (PRD §7.1: kunci peran, dompet/kategori khusus pemilik, batas nominal, alokasi, batas percobaan gabung, RPC `net_worth_series` & `monthly_totals`).
- `0003_wallet_guard_family_delete.sql`: aturan "minimal satu dompet aktif" tidak menghalangi penghapusan keluarga (cascade). Migrasi fitur berikutnya mulai dari `0004_`.
- Agent tidak bisa menerapkan migrasi ke DB online tanpa persetujuan user: setelah disetujui jalankan `npm run db:push -- --yes`.
- `npm run test:db` menjalankan uji RLS di `supabase/tests/` (transaksi selalu di-rollback). Migrasi baru bisa diuji dulu: `npm run test:db -- --preload=supabase/migrations/<file>.sql`.

**Cek:** `npm run test:db` lulus.

### Langkah 2 — Supabase client + database
```
Baca AGENTS.md, PRD.md bagian 3 dan 7, dan supabase/migrations/0001_init.sql.
Migrasi sudah saya jalankan di Supabase. Sekarang:
1. Buat lib/supabase/client.ts (browser), lib/supabase/server.ts (server, pakai cookies()), dan lib/supabase/proxy.ts (updateSession) sesuai pola resmi @supabase/ssr untuk Next.js 16, lalu proxy.ts di root yang memanggil updateSession untuk semua rute kecuali aset statis.
2. Jalankan npm run db:types dan pakai tipe Database di semua client.
3. Buat lib/queries/session.ts: getCurrentMember() → { user, member, family } atau null (cache per request).
Jangan buat UI dulu.
```
**Cek:** `npm run typecheck` lulus; `lib/database.types.ts` berisi tabel-tabel.

### Langkah 3 — Auth & onboarding
```
Baca AGENTS.md dan PRD.md bagian 3 dan F1, F2.
Buat halaman /masuk, /daftar, /lupa-password, /reset-password dan /onboarding dengan gaya design system (kartu putih rounded-lg di atas background mint, logo "Dompet Keluarga" dengan ikon account_balance_wallet, tombol primary).
- Daftar: nama, email, password (min 8) → supabase.auth.signUp dengan data { full_name } → langsung redirect ke /onboarding (konfirmasi email sudah dimatikan).
- Onboarding: dua pilihan (Tabs): "Buat keluarga baru" (nama keluarga → rpc create_family(p_family_name, p_display_name)) dan "Gabung keluarga" (kode undangan → rpc join_family). join_family mengembalikan NULL jika kode salah → tampilkan "Kode undangan tidak ditemukan"; error lain (sudah tergabung, terlalu banyak percobaan) tampilkan pesannya dalam Bahasa Indonesia.
- Layout app/(app)/layout.tsx: jika tidak login → /masuk; jika belum punya member → /onboarding. Halaman auth/onboarding: jika sudah lengkap → /.
- Semua aksi pakai Server Actions + zod.
Buat halaman / sementara yang hanya menampilkan "Halo, {nama}" dan tombol Keluar.
```
**Cek:** daftar akun A → buat keluarga; daftar akun B (jendela incognito) → gabung dengan kode; keduanya masuk ke `/`.

### Langkah 4 — App shell responsif
```
Baca AGENTS.md, PRD.md bagian 5, lalu design/stitch/1._beranda_dashboard/code.html (bottom nav HP) dan design/stitch/1._beranda_desktop/code.html (sidebar + top bar desktop).
Buat components/layout/AppShell dipakai app/(app)/layout.tsx:
- HP (<768px): header halaman + BottomNav (Beranda, Transaksi, tombol + bulat di tengah, Anggaran, Lainnya) persis seperti desain; konten diberi padding bawah 96px.
- Tablet (768–1023px): sidebar rail ikon 72px dengan tooltip + tombol + mengambang (FAB) kanan bawah.
- Desktop (≥1024px): sidebar penuh seperti desain (logo, nama keluarga, menu Beranda, Transaksi, Anggaran, Investasi, Target Tabungan, Utang & Piutang, Zakat & Sedekah, Laporan, Pengaturan) + TopBar (pencarian, pemilih bulan "Desember 2026", tombol mata sembunyikan saldo, notifikasi, avatar inisial anggota, tombol "Tambah Transaksi").
- Menu aktif disorot sesuai rute. Menu Tahap 2/3 membuka halaman "Segera hadir".
- Buat context HideAmountsProvider (simpan di localStorage) dan komponen <Money value sign /> yang menghormatinya (tampil Rp••••• saat disembunyikan).
- Buat context bulan terpilih (query param ?bulan=2026-12) dipakai pemilih bulan.
- Halaman /lainnya sesuai design/stitch/7._lainnya/code.html; di desktop redirect ke /.
```
**Cek:** ubah lebar browser 390 → 820 → 1440px, navigasi berubah dari bottom tab → rail → sidebar.

### Langkah 5 — Dompet
```
Baca AGENTS.md dan PRD.md F3.
Buat /dompet: daftar dompet (kartu: ikon sesuai tipe, label tipe "Tunai/Bank/E-Wallet/Investasi/Tabungan", nama, saldo dari view wallet_balances) dan total. Tambah/ubah lewat Dialog (desktop) / Sheet bawah (HP): nama, tipe, saldo awal (AmountInput), ikon. Arsipkan dompet; hapus hanya jika belum ada transaksi dan user pemilik.
Buat lib/queries/wallets.ts dan lib/actions/wallets.ts.
Buat juga komponen WalletCards untuk Beranda nanti (gaya kartu "Dompet" di design/stitch/1._beranda_dashboard/code.html).
```
**Cek:** tambah dompet BCA saldo awal 32.450.000 dan GoPay 1.850.000; tampil benar.

### Langkah 6 — Tambah transaksi
```
Baca AGENTS.md, PRD.md F4, design/stitch/2._tambah_transaksi/code.html (HP) dan design/stitch/3._tambah_transaksi_desktop/code.html (desktop).
Buat form Tambah Transaksi yang dipakai di:
- /transaksi/baru (halaman penuh, untuk HP dan akses langsung),
- Dialog dari tombol "Tambah Transaksi"/FAB di tablet & desktop (pakai intercepting route @modal/(.)transaksi/baru atau state Dialog, pilih yang paling sederhana).
HP: tab Pengeluaran/Pemasukan/Transfer, nominal besar, keypad (1-9, 000, 0, hapus), Reset, grid 8 kategori (7 terbanyak dipakai + Lainnya yang membuka daftar lengkap), chip Dompet/Tanggal/Anggota/Struk yang membuka sheet pilihan, tombol Simpan Transaksi.
Desktop: form seperti desain (Nominal, Kategori, Dompet dengan saldo, Tanggal, Anggota sebagai chip, Catatan, Unggah Foto Struk, Batal/Simpan).
Transfer: dompet asal + tujuan, tanpa kategori. Default tanggal hari ini (WIB), anggota = user login, dompet = terakhir dipakai (localStorage).
Foto struk: kompres ke webp maks 1600px di browser, upload ke bucket "receipts" path {family_id}/{uuid}.webp, simpan path di receipt_path.
Simpan lewat Server Action (zod), toast "Transaksi tersimpan", revalidatePath('/') dan '/transaksi', '/anggaran', lalu kembali.
```
**Cek:** catat pengeluaran, pemasukan, transfer; saldo dompet berubah benar.

### Langkah 7 — Daftar & detail transaksi
```
Baca AGENTS.md, PRD.md F5, design/stitch/3._transaksi/code.html dan design/stitch/2._transaksi_desktop/code.html.
Buat /transaksi:
- Filter chip Bulan, Anggota, Dompet, Kategori (disimpan di query params) + pencarian.
- HP/tablet: grup per hari dengan judul "Hari ini · 14 Des 2026" dan total harian; baris dengan ikon kategori berwarna (warna dari categories.color), keterangan (note atau nama kategori), "Dompet · Anggota · Jam", nominal berwarna. Transfer: "BCA → GoPay" biru.
- Desktop: tabel seperti desain + panel kanan "Detail Transaksi" saat baris dipilih (?id=...).
- Detail (sheet di HP): kategori, dompet, anggota, catatan, foto struk (signed URL), tombol Ubah (buka form langkah 6 terisi) dan Hapus (AlertDialog). Sembunyikan Ubah/Hapus jika user bukan pembuat dan bukan pemilik.
- Paginasi 50 baris, tombol "Muat lebih banyak".
```
**Cek:** filter bekerja; akun B tidak bisa menghapus transaksi akun A (tombol tidak ada, dan RLS menolak).

### Langkah 8 — Beranda
```
Baca AGENTS.md, PRD.md F6 dan rumus di bagian 7, design/stitch/1._beranda_dashboard/code.html dan design/stitch/1._beranda_desktop/code.html.
Buat lib/queries/dashboard.ts (server) yang menghitung untuk bulan terpilih: kekayaan bersih + perubahan vs akhir bulan lalu (nominal & %), riwayat kekayaan bersih 6 bulan, pemasukan/pengeluaran/sisa, tren 12 bulan, pengeluaran per kategori (top 5 + Lainnya), insight kenaikan kategori, 5 transaksi terbaru. Tulis fungsi hitungnya sebagai fungsi murni di lib/calc/ dan beri tes Vitest.
Susun Beranda persis seperti desain HP dan desktop memakai Recharts (sparkline/garis kecil kekayaan, batang/garis tren 12 bulan, donut kategori dengan total di tengah). Sembunyikan "Tagihan Mendatang" (Tahap 2). Tampilkan keadaan kosong "Catat transaksi pertama" bila belum ada transaksi. Pakai Skeleton saat loading (loading.tsx).
```
**Cek:** angka di Beranda sama dengan hitungan manual dari transaksi yang Anda input.

### Langkah 9 — Anggaran & alokasi gaji
```
Baca AGENTS.md, PRD.md F7 dan rumus "Pemakaian anggaran" & "Amplop alokasi gaji" di bagian 7, design/stitch/4._anggaran/code.html dan design/stitch/4._anggaran_desktop/code.html.
Buat /anggaran:
- Daftar anggaran per kategori bulan terpilih: ikon, nama, "Rp3.960.000 / Rp3.500.000", persen, progress bar warna sesuai status (normal teal, ≥80% oranye "Mendekati batas"/"Hampir penuh", ≥100% merah "Melebihi batas RpX"), urut persen tertinggi.
- Atur anggaran (Dialog/Sheet): daftar semua kategori pengeluaran dengan input nominal; tombol "Salin dari bulan lalu".
- Amplop alokasi gaji (Kebutuhan/Tabungan/Investasi/Keinginan) dengan alokasi dan sisa; pemilik bisa ubah persen (total harus 100%) yang disimpan di families.allocation.
Hitungan sebagai fungsi murni di lib/calc/budget.ts + tes Vitest.
```

### Langkah 10 — Pengaturan, anggota, kategori
```
Baca AGENTS.md dan PRD.md F2 dan F8.
Buat /pengaturan (nama tampilan, ubah password, nama keluarga untuk pemilik, Keluar), /pengaturan/anggota (daftar anggota dengan avatar inisial & peran, kode undangan + tombol Salin + "Buat kode baru" via rpc regenerate_invite_code, tambah anggota tanpa login, ubah nama, hapus anggota tanpa transaksi), /pengaturan/kategori (tab Pengeluaran/Pemasukan, tambah/ubah nama, pilih ikon dari daftar Material Symbols yang relevan, warna food/transport/bills/edu/health/shopping, bucket alokasi, arsipkan).
Aksi khusus pemilik disembunyikan untuk anggota biasa.
```

### Langkah 11 — Rapikan & rilis MVP
```
Baca AGENTS.md dan PRD.md bagian 9 (Tahap 1) dan 10.
Audit seluruh fitur Tahap 1 terhadap checklist kriteria penerimaan di PRD; buat daftar yang belum terpenuhi lalu perbaiki. Periksa: semua teks Bahasa Indonesia, semua angka tabular-nums & lewat formatRupiah, label aksesibilitas pada tombol ikon, target sentuh ≥44px, halaman error.tsx dan not-found.tsx ramah, metadata judul halaman "<Halaman> — Dompet Keluarga". Hapus /dev/tokens. Pastikan npm run build lulus.
```
**Cek:** uji dengan 2 akun di 2 keluarga berbeda: tidak ada data yang bocor. Push → Vercel. **MVP selesai.**

---

## TAHAP 2

### Langkah 12 — Tagihan
```
Baca AGENTS.md dan PRD.md F11 serta tabel bills di bagian 7.
Buat migrasi baru supabase/migrations/0004_bills.sql (tabel bills dengan family_id + RLS seperti 0001, uji di supabase/tests/), jalankan db:types. Buat /tagihan (daftar, tambah/ubah, tombol Bayar yang membuat transaksi expense lalu memajukan next_due_date), tampilkan "Tagihan Mendatang" (3 terdekat) di Beranda seperti desain, dan badge jumlah tagihan ≤3 hari di ikon notifikasi.
```

### Langkah 13 — Investasi
```
Baca AGENTS.md, PRD.md F9 serta tabel investment_* di bagian 7, design/stitch/5._investasi/code.html dan design/stitch/5._investasi_desktop/code.html.
Buat migrasi 0005_investments.sql (investment_holdings, investment_valuations, investment_trades + RLS). Buat /investasi persis seperti desain: total portofolio, keuntungan, modal pokok, grafik riwayat 6 bulan, donut alokasi aset, daftar/tabel kepemilikan. Tombol Beli/Jual (Dialog) dengan opsi membuat transfer dari dompet bank. Aksi "Perbarui nilai" per produk. Ubah perhitungan kekayaan bersih dan saldo dompet bertipe investment sesuai PRD bagian 7.
```

### Langkah 14 — Target tabungan
```
Baca AGENTS.md, PRD.md F10, design/stitch/6._target_tabungan/code.html.
Buat migrasi 0006_goals.sql (savings_goals, goal_contributions + RLS). Buat /target sesuai desain HP; versi desktop pakai grid 2–3 kolom kartu yang sama di dalam AppShell. Tambah target, tambah setoran (opsional transfer ke dompet tabungan), tandai selesai. Hitung "Saran nabung" sesuai rumus PRD, dengan tes Vitest.
```

### Langkah 15 — Laporan
```
Baca AGENTS.md dan PRD.md F12.
Buat /laporan: pilih Bulanan/Tahunan + periode; ringkasan pemasukan/pengeluaran/sisa dan perbandingan periode sebelumnya; grafik per kategori, per anggota, per dompet; tabel detail; tombol Ekspor CSV. Gunakan gaya kartu & grafik yang sama dengan Beranda.
```

---

## TAHAP 3

### Langkah 16 — Utang & piutang
```
Baca AGENTS.md dan PRD.md F13. Migrasi 0007_debts.sql (debts, debt_payments + RLS). Buat /utang dengan tab Utang/Piutang, sisa, cicilan, jatuh tempo; masukkan ke kekayaan bersih.
```

### Langkah 17 — Zakat & sedekah
```
Baca AGENTS.md dan PRD.md F14. Migrasi 0008_zakat.sql. Buat /zakat: kalkulator zakat maal (harta − utang jatuh tempo, nisab 85 g emas × harga emas yang diisi manual, 2,5%), zakat fitrah (jumlah jiwa × nominal per jiwa), catatan pembayaran (otomatis membuat transaksi kategori Zakat & Sedekah), total per tahun.
```

### Langkah 18 — Impor & backup
```
Baca AGENTS.md dan PRD.md F15. Buat /impor: unggah CSV, pemetaan kolom (tanggal, keterangan, nominal, tipe, kategori, dompet), pratinjau 20 baris, impor; ekspor semua data keluarga ke JSON dan CSV; pulihkan dari JSON (dengan konfirmasi).
```

### Langkah 19 — PWA
```
Baca AGENTS.md dan PRD.md F16. Tambahkan app/manifest.ts (nama "Dompet Keluarga", warna tema #0F9D8A, background #F5FBF8, ikon 192/512 dan maskable), service worker sederhana untuk halaman offline "Tidak ada koneksi", dan meta untuk iOS (apple-touch-icon). Pastikan bisa "Tambah ke Layar Utama" di Android dan iPhone.
```
