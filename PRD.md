# PRD — Dompet Keluarga

> Product Requirements Document · versi 1.2 · 15 Des 2026
> v1.2: keputusan hak kelola dompet & kategori (khusus pemilik), aturan transfer di amplop alokasi, dan saldo dompet investasi (menutup pertanyaan terbuka #7).
> v1.1: menutup celah keamanan peran & data, menambah aturan kasus tepi (§7.1), alur callback auth, dan pertanyaan terbuka baru.
> Aplikasi pencatat keuangan keluarga Indonesia. Satu web app responsif (HP, tablet, laptop) di Vercel + Supabase.
> Dokumen ini ditulis supaya bisa dibaca manusia **dan** dipakai sebagai konteks oleh AI coding agent (Claude Code / Copilot) di VS Code.

Dokumen terkait:
- `AGENTS.md` / `CLAUDE.md` — aturan kerja untuk AI agent (wajib dibaca agent tiap sesi)
- `docs/SETUP.md` — setup GitHub, Supabase, Vercel dari nol
- `docs/BUILD_PLAN.md` — urutan pengerjaan + prompt siap tempel untuk AI agent
- `supabase/migrations/0001_init.sql` — skema database Tahap 1 + RLS
- `design/stitch/` — desain asli dari Google Stitch (HTML + design system)

---

## 1. Ringkasan

**Masalah.** Keuangan keluarga tersebar di banyak dompet (tunai, rekening bank, e-wallet, investasi) dan dipegang lebih dari satu orang. Suami dan istri sulit tahu berapa sisa uang bulan ini, kategori apa yang boros, dan apakah anggaran masih aman.

**Solusi.** Dompet Keluarga: satu tempat bersama untuk mencatat pemasukan, pengeluaran, dan transfer antar dompet. Setiap anggota keluarga punya login sendiri, tapi datanya digabung dalam satu keluarga. Aplikasi memberi ringkasan kekayaan bersih, anggaran per kategori, dan alokasi gaji (aturan 50/20/20/10).

**Sasaran utama (Tahap 1):**
1. Mencatat satu transaksi dalam ≤ 10 detik di HP.
2. Semua anggota keluarga melihat data yang sama secara langsung (setelah refresh/navigasi).
3. Kepala keluarga tahu sisa anggaran tiap kategori bulan ini dalam 1 layar.

**Di luar cakupan (sengaja tidak dibuat):** sinkronisasi otomatis ke bank/e-wallet, harga saham/reksa dana real-time, multi-mata uang, aplikasi native Android/iOS, login Google.

---

## 2. Pengguna & peran

| Peran | Siapa | Bisa apa |
|---|---|---|
| **Pemilik (owner)** | Yang membuat keluarga (mis. Budi) | Semua hak anggota + kelola anggota, dompet, kategori, pengaturan alokasi, buat ulang kode undangan, ubah/hapus transaksi siapa pun |
| **Anggota (member)** | Yang bergabung lewat kode undangan (mis. Sari) | Catat transaksi, lihat semua data keluarga, ubah/hapus transaksi buatannya sendiri, atur anggaran |
| **Anggota tanpa login** | Anak (mis. Raka) | Bukan user. Hanya nama yang bisa dipilih di kolom "Anggota" saat mencatat transaksi. Dibuat oleh pemilik. |

Aturan:
- Satu akun login = tepat satu keluarga (batasan MVP, menyederhanakan query).
- Satu keluarga = banyak anggota.
- Contoh data desain: *Keluarga Santoso* — Budi (pemilik), Sari (anggota), Raka (anak, tanpa login).
- Tepat **satu pemilik** per keluarga. Peran tidak bisa diubah oleh anggota (termasuk mengubah perannya sendiri); di MVP tidak ada pengalihan kepemilikan.
- Anggota hanya boleh mengubah `display_name` dan `avatar_color` miliknya sendiri. Kolom `role`, `user_id`, dan `family_id` di `members` tidak bisa diubah lewat client; dijaga di database (trigger/grant kolom), bukan hanya disembunyikan di UI.
- Pemilik tidak bisa keluar dari keluarga atau menghapus dirinya sendiri di MVP.

---

## 3. Autentikasi & alur keluarga

**Metode:** email + password (Supabase Auth). Registrasi **langsung aktif** tanpa konfirmasi email (setting "Confirm email" dimatikan di Supabase, lihat `docs/SETUP.md`).

> Catatan risiko: tanpa konfirmasi email, orang bisa mendaftar pakai email yang bukan miliknya. Untuk aplikasi keluarga ini dapat diterima. Lupa password tetap butuh email; email bawaan Supabase dibatasi beberapa email/jam, jadi pasang SMTP sendiri (mis. Resend) sebelum dipakai banyak orang.

**Alur:**
1. `/daftar` — nama, email, password (min. 8 karakter). Setelah daftar → langsung login → diarahkan ke `/onboarding`.
2. `/onboarding` — pilih salah satu:
   - **Buat keluarga baru**: isi nama keluarga ("Keluarga Santoso"). Sistem membuat keluarga, menjadikan user pemilik, membuat kategori default dan dompet "Kas".
   - **Gabung keluarga**: masukkan kode undangan 8 karakter dari pemilik. User menjadi anggota.
3. `/masuk` — email + password. Jika user belum punya keluarga → `/onboarding`, jika sudah → `/` (Beranda).
4. `/lupa-password` dan `/reset-password` — reset lewat email Supabase. Tautan di email mengarah ke route handler `/auth/callback?next=/reset-password` yang menukar `code` menjadi sesi (`exchangeCodeForSession`, pola PKCE `@supabase/ssr`), lalu membuka `/reset-password`. Tautan kedaluwarsa/tidak valid → pesan "Tautan sudah tidak berlaku, minta tautan baru". URL situs (lokal + Vercel) wajib didaftarkan di Supabase → Auth → URL Configuration.
5. Logout dari menu Lainnya / avatar.
6. `/lupa-password` selalu menampilkan pesan yang sama ("Jika email terdaftar, tautan reset sudah dikirim") supaya tidak membocorkan email mana yang terdaftar.

**Kode undangan:** tampil di Pengaturan → Anggota Keluarga, dengan tombol salin dan "Buat kode baru" (kode lama tidak berlaku). Percobaan gabung dengan kode salah dibatasi (mis. 10 kali per jam per akun) untuk mencegah tebak-tebakan kode.

**Proteksi rute:** semua halaman di grup `(app)` wajib login dan wajib sudah punya keluarga. Dicek di `proxy.ts` (Next.js 16; dulu bernama `middleware.ts`) untuk refresh sesi + di layout server untuk cek keluarga.

---

## 4. Tech stack

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Framework | **Next.js 16 (App Router) + TypeScript (strict)** | Satu codebase untuk semua ukuran layar, native di Vercel |
| Styling | **Tailwind CSS v4** + token dari desain Stitch | Desain Stitch sudah ditulis dalam kelas Tailwind |
| Komponen | **shadcn/ui** (Dialog, Sheet, Select, Popover, Calendar, Tabs, Dropdown, Toast/Sonner) | Komponen aksesibel yang bisa di-styling ulang |
| Ikon | **Material Symbols Outlined** (sesuai desain) | Desain memakai nama ikon Material, mis. `restaurant`, `payments` |
| Font | **Inter** via `next/font/google`, `tabular-nums` untuk angka | Sesuai design system |
| Grafik | **Recharts** | Donut kategori, garis/batang tren |
| Form & validasi | **react-hook-form + zod** | Validasi sama di client dan server |
| Tanggal | **date-fns** + locale `id` | "14 Des 2026", "Hari ini", "Kemarin" |
| Database & Auth | **Supabase** (Postgres, Auth, Row Level Security, Storage untuk foto struk) | Sesuai permintaan |
| Akses Supabase | `@supabase/ssr` + `@supabase/supabase-js`, tipe dari `supabase gen types` | Pola resmi Supabase untuk Next.js App Router |
| Migrasi | **Supabase CLI** (`supabase/migrations/*.sql`) | Skema tercatat di git |
| Hosting | **Vercel** (auto-deploy dari GitHub, preview per branch) | Sesuai permintaan |
| Tes | **Vitest** untuk fungsi murni (format uang, hitungan anggaran) | Ringan |
| PWA (Tahap 3) | manifest Next.js + service worker sederhana | Bisa "Tambah ke layar utama" |

**Pola data:**
- **Baca data**: di Server Component memakai Supabase server client.
- **Tulis data**: Server Actions (`'use server'`) dengan validasi zod, lalu `revalidatePath()`.
- **Keamanan**: semua tabel pakai RLS. Kunci yang dipakai di app hanya *publishable/anon key*; *secret/service_role key* tidak pernah dipakai di kode aplikasi.
- **Uang**: disimpan sebagai `bigint` dalam Rupiah utuh (tanpa desimal). Jangan pakai `float`.
- **Zona waktu**: semua perhitungan "bulan ini", "hari ini" memakai `Asia/Jakarta`.

---

## 5. Tampilan responsif (satu aplikasi, tiga ukuran)

Bukan dua aplikasi. Satu web app yang tata letaknya berubah sesuai lebar layar:

| Ukuran | Lebar | Navigasi | Tata letak | Acuan desain |
|---|---|---|---|---|
| **HP** | < 768px | Bottom tab bar: Beranda · Transaksi · **(+)** · Anggaran · Lainnya. Tombol + di tengah membuka Tambah Transaksi | 1 kolom, padding 16px, ruang bawah 96px | file Stitch mobile (`1._beranda_dashboard`, `3._transaksi`, dst.) |
| **Tablet** | 768–1023px | Sidebar ikon ramping (rail, ±72px) dengan semua menu; tombol + mengambang | 2 kolom kartu; tabel transaksi jadi daftar kartu | turunan dari desain desktop dan HP |
| **Laptop/Desktop** | ≥ 1024px | Sidebar penuh (logo, nama keluarga, 9 menu) + top bar (cari, pemilih bulan, sembunyikan saldo, notifikasi, avatar anggota, tombol "Tambah Transaksi") | Grid multi-kolom, tabel | file Stitch `*_desktop` |

Tambah Transaksi: di HP tampil sebagai halaman/sheet layar penuh dengan keypad angka; di tablet & desktop tampil sebagai Dialog (modal) berupa form biasa.

Layar yang tidak punya versi desktop di Stitch (Target Tabungan, Lainnya, dll.) dibuat dengan pola desktop yang sama: sidebar + top bar + konten berupa grid kartu. Di desktop menu "Lainnya" tidak perlu, karena semua menu sudah ada di sidebar.

---

## 6. Design system (ringkas)

Sumber lengkap: `design/stitch/dompet_keluarga_design_system.md`. Token harus dipindahkan ke `app/globals.css` lewat `@theme` (Tailwind v4), dengan nama yang sama seperti di Stitch supaya kelas HTML Stitch bisa disalin hampir apa adanya.

- **Warna utama**: brand-teal `#0F9D8A` (aksen, tab aktif, FAB), primary `#00685B` (tombol berteks), background `#F5FBF8`, kartu `#FFFFFF`.
- **Warna uang**: pemasukan `#15803D` (hijau), pengeluaran `#DC2626` (merah), transfer `#2563EB` (biru), peringatan `#C2410C` (oranye; anggaran ≥ 80%, tagihan dekat jatuh tempo).
- **Warna kategori**: food, transport, bills, edu, health, shopping (masing-masing bg + fg).
- **Font**: Inter; skala display-lg 36/28px s.d. label-sm 11px. Semua angka `tabular-nums`.
- **Radius**: kartu 16px, baris/input 12px, bottom sheet 24px, pill/avatar full.
- **Bayangan**: `0 2px 12px rgba(23,29,27,0.05)` + garis 1px `outline-variant`.
- **Gerak**: 120ms untuk tap/tab, 250ms untuk sheet dan progress bar.
- **Bahasa UI**: Bahasa Indonesia sehari-hari, sentence case.
- **Format uang**: `Rp1.500.000` (tanpa spasi, titik ribuan, tanpa desimal), `+Rp8.500.000`, `-Rp45.000`; ringkas `Rp18,5 jt`.
- **Format tanggal**: `14 Des 2026`, `Hari ini`, `Kemarin`, `Jatuh tempo 20 Des`.
- **Mode gelap**: tidak di MVP.

---

## 7. Model data (ringkas)

Skema SQL Tahap 1 ada di `supabase/migrations/0001_init.sql`, ditambah `0002_hardening.sql` untuk aturan integritas di §7.1 (wajib dibuat sebelum MVP rilis).

**Tahap 1**

| Tabel | Isi penting |
|---|---|
| `families` | nama, `invite_code`, `allocation` (jsonb persen kebutuhan/tabungan/investasi/keinginan, default 50/20/20/10) |
| `members` | `family_id`, `user_id` (null untuk anak tanpa login, unik), `display_name`, `role` (owner/member), `avatar_color` |
| `wallets` | nama, `type` (cash, bank, ewallet, investment, savings), `opening_balance`, `icon`, `is_archived` |
| `categories` | nama, `kind` (expense/income), `icon` (nama Material Symbol), `color` (food/transport/…), `bucket` (kebutuhan/keinginan/tabungan/investasi, untuk alokasi gaji) |
| `transactions` | `type` (expense/income/transfer), `amount` (>0), `wallet_id`, `to_wallet_id` (khusus transfer), `category_id` (wajib kecuali transfer), `member_id`, `occurred_at`, `note`, `receipt_path`, `created_by` |
| `budgets` | `category_id`, `month` (tanggal 1), `amount`; unik per kategori per bulan |
| view `wallet_balances` | saldo = saldo awal + pemasukan − pengeluaran − transfer keluar + transfer masuk |

**Tahap 2** (dibuat sebagai migrasi baru saat tiba gilirannya)

| Tabel | Isi penting |
|---|---|
| `investment_holdings` | `wallet_id` (dompet bertipe investment), nama produk, `asset_type` (reksa_dana, saham, emas, deposito, obligasi, kripto, lainnya), `quantity` + `unit_label` (Unit/Lot/gram/Bulan), `cost_basis` (modal), `current_value` (diisi manual), `value_updated_at` |
| `investment_valuations` | riwayat nilai per holding per tanggal (untuk grafik "Riwayat Nilai Portofolio") |
| `investment_trades` | beli/jual: holding, jenis, nominal, quantity, tanggal, opsional `transaction_id` (transfer dari dompet bank) |
| `savings_goals` | nama, ikon, `target_amount`, `target_date`, opsional `wallet_id` |
| `goal_contributions` | goal, nominal, tanggal, anggota, opsional `transaction_id` |
| `bills` | nama, ikon, kategori, dompet default, nominal, `due_day` (1–31), `recurrence` (monthly/yearly/once), `next_due_date`, `is_active` |

**Tahap 3**

| Tabel | Isi penting |
|---|---|
| `debts` | `direction` (utang = kita berutang / piutang = orang berutang ke kita), nama pihak, nominal pokok, jatuh tempo, catatan, status |
| `debt_payments` | debt, nominal, tanggal, opsional `transaction_id` |
| `zakat_records` | jenis (maal, fitrah, sedekah, infak), nominal, tanggal, penerima, opsional `transaction_id`; plus pengaturan harga emas untuk nisab |

**Rumus penting**
- **Saldo dompet**: dari view `wallet_balances`.
- **Kekayaan bersih (Tahap 1)**: jumlah saldo semua dompet yang tidak diarsipkan. **Tahap 2**: saldo dompet non-investasi + saldo dompet investasi (lihat di bawah) − sisa utang (Tahap 3) + sisa piutang (Tahap 3).
- **Saldo dompet investasi (Tahap 2)**: kas belum diinvestasikan + nilai investasi. Kas = saldo dari transaksi (`wallet_balances`) − total beli + total jual (`investment_trades`). Nilai investasi = jumlah `current_value` holding di dompet itu. Transfer ke dompet investasi menambah kas; membeli memindahkan kas ke holding tanpa mengubah kekayaan bersih; kekayaan bersih baru berubah saat nilai diperbarui.
- **Perubahan bulan ini** (`+Rp6.450.000`, `+4,5%`): kekayaan bersih sekarang dibanding akhir bulan lalu.
- **Pemasukan/Pengeluaran/Sisa bulan ini**: jumlah transaksi income/expense di bulan terpilih (transfer tidak dihitung). Sisa = pemasukan − pengeluaran.
- **Pemakaian anggaran**: jumlah expense di kategori itu pada bulan itu ÷ anggaran. Status: < 80% normal (teal), 80–99% "Mendekati batas"/"Hampir penuh" (oranye), ≥ 100% "Melebihi batas RpX" (merah).
- **Amplop alokasi gaji**: alokasi = total pemasukan bulan ini × persen. Terpakai untuk *kebutuhan/keinginan* = expense di kategori dengan bucket itu. Terpakai untuk *tabungan/investasi* = expense di kategori bucket itu + transfer masuk ke dompet bertipe `savings`/`investment` **dari dompet yang bukan** `savings`/`investment` (pindah antar dompet tabungan/investasi tidak dihitung, supaya tidak dobel). Transfer keluar dari dompet tabungan/investasi tidak mengurangi terpakai. Sisa = alokasi − terpakai.
- **Insight** ("Pengeluaran makan naik 30% dari bulan lalu"): kategori dengan kenaikan persen terbesar dibanding bulan lalu (minimal Rp100.000 selisih). Jika tidak ada, sembunyikan kartu.
- **Saran nabung** (Tahap 2): (target − terkumpul) ÷ sisa bulan sampai tanggal target, dibulatkan ke atas ke Rp25.000. Jika tanggal target sudah lewat atau tinggal < 1 bulan → sisa kekurangan ditampilkan sekaligus. Jika sudah tercapai → "Target tercapai".
- **Kekayaan bersih pada tanggal tertentu** (untuk "perubahan bulan ini" dan grafik 6 bulan): saldo awal semua dompet + efek transaksi dengan `occurred_at` ≤ akhir bulan itu (WIB). View `wallet_balances` hanya memberi saldo *sekarang*, jadi riwayat dihitung lewat fungsi SQL/RPC (mis. `net_worth_series(p_months int)`) atau query agregat per bulan, bukan dengan memanggil view berulang. Untuk riwayat, semua dompet (termasuk yang sekarang diarsipkan) ikut dihitung.

### 7.1 Aturan bisnis & kasus tepi

**Integritas data (dijaga di database, bukan hanya UI)** — dibuat di migrasi baru `0002_hardening.sql`:
- `members`: anggota non-pemilik hanya bisa mengubah `display_name`/`avatar_color` barisnya sendiri; `role`, `user_id`, `family_id` tidak bisa diubah lewat client. Pemilik tidak bisa menurunkan perannya sendiri.
- `members`: anggota yang sudah punya transaksi tidak bisa dihapus (FK `transactions.member_id` → `on delete restrict`, atau cek di trigger). Berlaku untuk anggota login maupun tanpa login.
- `transactions`: `created_by` dan `family_id` tidak bisa diubah setelah dibuat.
- `families.allocation`: check constraint — 4 kunci (kebutuhan, tabungan, investasi, keinginan), masing-masing bilangan bulat 0–100, total = 100.
- `categories.kind` tidak bisa diubah jika kategori sudah dipakai transaksi/anggaran.
- `transactions.amount` dan nominal lain: maksimal Rp999.999.999.999 (validasi zod + check constraint), supaya aman di `number` JavaScript.
- `receipt_path` harus diawali `{family_id}/` milik user (validasi di Server Action).
- Pembatasan percobaan `join_family` (lihat §3).
- `wallets` dan `categories`: tambah, ubah, arsipkan, hapus **khusus pemilik** (policy `is_family_owner()`). Anggota hanya membaca dan memakainya saat mencatat transaksi.

**Dompet & kategori yang diarsipkan**
- Tidak muncul di pilihan saat mencatat transaksi baru, tetapi tetap tampil pada transaksi lama, laporan, dan filter.
- Mengubah transaksi lama yang memakai dompet/kategori terarsip tetap boleh; pilihan terarsip ditampilkan sebagai nilai saat ini.
- Dompet hanya bisa diarsipkan jika saldonya Rp0 (pindahkan dulu sisanya lewat transfer). Dengan begitu kekayaan bersih tidak berubah karena pengarsipan. Dompet terarsip disembunyikan dari kartu Beranda dan bisa dipulihkan dari `/dompet`.
- Kategori terarsip tidak muncul di daftar Atur Anggaran; anggaran yang sudah ada tetap tampil di bulan itu.

**Transaksi**
- "Keterangan" di daftar = `note`; jika kosong, tampilkan nama kategori (transfer: "BCA → GoPay"). Pencarian teks mencari di `note` dan nama kategori.
- Waktu: form hanya memilih tanggal. Jika tanggal = hari ini → pakai jam sekarang (WIB); tanggal lain → pukul 12:00 WIB. Jam ditampilkan di daftar.
- Tanggal di masa depan tidak diperbolehkan di MVP (pemilih tanggal maksimal hari ini WIB); validasi juga di Server Action.
- Saldo dompet boleh menjadi negatif (tidak diblokir), tetapi form menampilkan peringatan "Saldo dompet akan minus".
- Mengubah transaksi boleh mengganti tipe, nominal, dompet, kategori, tanggal, anggota, catatan, dan struk.
- Menghapus transaksi atau mengganti struk juga menghapus file struk lama di Storage.
- Jika `member_id` kosong (anggota sudah dihapus — seharusnya tidak terjadi setelah aturan di atas), tampilkan "—".

**Perhitungan dengan pembagi nol / data kosong**
- Perubahan kekayaan bersih (%): jika kekayaan akhir bulan lalu ≤ 0 → tampilkan nominal saja, tanpa persen.
- Pengeluaran "% dari pemasukan": jika pemasukan 0 → "—".
- Anggaran Rp0 atau kategori tanpa anggaran tapi ada pengeluaran → tampil "Belum ada anggaran" dengan nominal terpakai, tidak dihitung persen; diletakkan setelah kategori beranggaran.
- Amplop alokasi saat pemasukan bulan ini 0 → alokasi Rp0, tampilkan ajakan "Catat pemasukan untuk melihat alokasi". Sisa amplop boleh negatif (merah, "Lebih RpX").
- Insight: kategori yang bulan lalu Rp0 tidak dihitung (persen tak terhingga); hanya kenaikan, bukan penurunan.
- Sisa bulan ini boleh negatif → tampil merah dengan tanda `-`.

**Anggaran**
- "Salin dari bulan lalu" hanya mengisi kategori yang belum punya anggaran di bulan tujuan; yang sudah ada tidak ditimpa. Jika bulan lalu kosong → pesan "Bulan lalu belum ada anggaran".
- Anggaran berlaku per bulan; tidak otomatis berulang ke bulan berikutnya.

**Bulan terpilih**
- Satu sumber: query param `?bulan=YYYY-MM` (default bulan berjalan WIB), dipakai Beranda, Transaksi, dan Anggaran. HP memilih bulan lewat chip/tombol ‹ › di header halaman; desktop lewat top bar.
- Beranda dan Transaksi tidak bisa memilih bulan setelah bulan berjalan; Anggaran boleh sampai 1 bulan ke depan (untuk menyiapkan anggaran bulan depan).

**Sembunyikan saldo**
- Mode sembunyi juga menyembunyikan label sumbu & tooltip grafik, dan total di tengah donut.

**Kategori default** (dibuat otomatis saat keluarga dibuat):
- Pengeluaran: Makan & Minum (`restaurant`, food, kebutuhan), Belanja Rumah (`shopping_basket`, shopping, kebutuhan), Transportasi (`directions_car`, transport, kebutuhan), Tagihan & Utilitas (`receipt`, bills, kebutuhan), Pendidikan Anak (`school`, edu, kebutuhan), Kesehatan (`medical_services`, health, kebutuhan), Hiburan (`movie`, shopping, keinginan), Zakat & Sedekah (`volunteer_activism`, health, kebutuhan), Lainnya (`more_horiz`, null, keinginan).
- Pemasukan: Gaji (`payments`), Bonus (`redeem`), Usaha (`storefront`), Hasil Investasi (`trending_up`), Lainnya (`more_horiz`).

---

## 8. Peta halaman & rute

Kode memakai bahasa Inggris; URL dan teks UI memakai bahasa Indonesia.

| Rute | Halaman | Tahap | Desain HP | Desain desktop |
|---|---|---|---|---|
| `/masuk`, `/daftar`, `/lupa-password`, `/reset-password` | Auth | 1 | (buat dengan gaya design system) | sama, kartu di tengah |
| `/onboarding` | Buat / gabung keluarga | 1 | (buat) | (buat) |
| `/` | Beranda | 1 | `1._beranda_dashboard` | `1._beranda_desktop` |
| `/transaksi` | Daftar transaksi + filter + detail | 1 | `3._transaksi` | `2._transaksi_desktop` |
| `/transaksi/baru` (+ modal) | Tambah transaksi | 1 | `2._tambah_transaksi` | `3._tambah_transaksi_desktop` |
| `/transaksi/[id]` | Detail & ubah transaksi | 1 | (sheet, turunan) | panel kanan "Detail Transaksi" |
| `/anggaran` | Anggaran & alokasi gaji | 1 | `4._anggaran` | `4._anggaran_desktop` |
| `/dompet` | Daftar & kelola dompet | 1 | (turunan kartu dompet Beranda) | (turunan) |
| `/lainnya` | Menu lainnya (HP/tablet saja) | 1 | `7._lainnya` | — (redirect ke `/`) |
| `/pengaturan` | Profil, keluarga, logout | 1 | (turunan) | (turunan) |
| `/pengaturan/anggota` | Anggota + kode undangan | 1 | (turunan) | (turunan) |
| `/pengaturan/kategori` | Kelola kategori | 1 | (turunan) | (turunan) |
| `/investasi` | Portofolio | 2 | `5._investasi` | `5._investasi_desktop` |
| `/target` | Target tabungan | 2 | `6._target_tabungan` | (turunan) |
| `/tagihan` | Tagihan rutin | 2 | (turunan kartu Beranda) | (turunan) |
| `/laporan` | Laporan bulanan/tahunan | 2 | (buat) | (buat) |
| `/utang` | Utang & piutang | 3 | (buat) | (buat) |
| `/zakat` | Zakat & sedekah | 3 | (buat) | (buat) |
| `/impor` | Impor CSV & backup | 3 | (buat) | (buat) |

Sebelum fitur Tahap 2/3 dibuat, menu-nya tetap tampil di sidebar dan halaman Lainnya, tetapi membuka halaman "Segera hadir".

---

## 9. Fitur & kriteria penerimaan

Format: **[ID] Fitur** — kriteria yang harus benar sebelum fitur dianggap selesai.

### Tahap 1 — MVP

**F1. Registrasi & login**
- [ ] Daftar dengan nama, email, password; langsung masuk tanpa cek email.
- [ ] Email sudah terdaftar → pesan "Email sudah terdaftar".
- [ ] Login salah → pesan "Email atau password salah".
- [ ] Belum login → semua rute app diarahkan ke `/masuk`.
- [ ] Login tapi belum punya keluarga → diarahkan ke `/onboarding`.
- [ ] Lupa password mengirim email reset; tautan membuka `/reset-password`.

**F2. Keluarga & anggota**
- [ ] Buat keluarga: user jadi pemilik, kategori default + dompet "Kas" terbuat otomatis.
- [ ] Gabung dengan kode undangan (tidak peka huruf besar/kecil). Kode salah → "Kode undangan tidak ditemukan".
- [ ] User yang sudah punya keluarga tidak bisa membuat/gabung keluarga lain.
- [ ] Pemilik bisa menambah anggota tanpa login (nama saja), mengganti nama, menghapus anggota (login maupun tanpa login) yang belum punya transaksi. Anggota yang punya transaksi → pesan "Anggota ini sudah punya transaksi dan tidak bisa dihapus". Anggota login yang dihapus diarahkan ke `/onboarding` saat membuka app berikutnya.
- [ ] Anggota biasa tidak bisa mengubah perannya atau peran orang lain, termasuk lewat panggilan langsung ke Supabase (diuji dengan `update members set role='owner'` dari akun anggota → ditolak).
- [ ] Pemilik bisa membuat kode undangan baru; kode lama langsung tidak berlaku.
- [ ] Avatar inisial anggota (B, S, R) tampil di header sesuai desain.
- [ ] User dari keluarga A tidak bisa melihat data keluarga B dengan cara apa pun (dijamin RLS; diuji dengan 2 akun).

**F3. Dompet**
- [ ] Pemilik bisa tambah/ubah/arsipkan dompet (anggota hanya melihat): nama, tipe (Tunai, Bank, E-Wallet, Investasi, Tabungan), saldo awal.
- [ ] Saldo tiap dompet dihitung otomatis dari transaksi.
- [ ] Beranda menampilkan kartu dompet sesuai desain (label tipe, nama, saldo) + "Lihat semua" ke `/dompet`.
- [ ] Dompet yang punya transaksi tidak bisa dihapus, hanya diarsipkan. Arsip hanya jika saldo Rp0; dompet terarsip bisa dipulihkan.
- [ ] Minimal satu dompet aktif harus ada (dompet aktif terakhir tidak bisa diarsipkan).

**F4. Tambah transaksi**
- [ ] Tab Pengeluaran / Pemasukan / Transfer (warna merah/hijau/biru).
- [ ] HP: nominal besar di atas, keypad 1–9, 000, 0, hapus; tombol Reset; grid kategori 8 ikon (7 teratas + Lainnya untuk daftar lengkap); chip Dompet, Tanggal, Anggota, Struk; tombol "Simpan Transaksi".
- [ ] Desktop: form dengan Nominal (Rp), Kategori (select), Dompet (select dengan saldo), Tanggal, Anggota (chip pilihan), Catatan, Unggah Foto Struk; tombol Batal / Simpan.
- [ ] Transfer: pilih dompet asal dan tujuan (tidak boleh sama), tanpa kategori.
- [ ] Default: tanggal hari ini, anggota = user yang login, dompet = dompet terakhir dipakai.
- [ ] Nominal wajib > 0 dan ≤ Rp999.999.999.999; tampil terformat `Rp50.000` saat diketik.
- [ ] Tanggal tidak boleh di masa depan; jam mengikuti aturan §7.1.
- [ ] Dompet/kategori terarsip tidak muncul di pilihan. Jika dompet "terakhir dipakai" sudah diarsipkan, pakai dompet aktif pertama.
- [ ] Peringatan (bukan blokir) jika transaksi membuat saldo dompet minus.
- [ ] Foto struk opsional (jpg/png/webp, maks 5 MB, dikompres di browser), disimpan di bucket privat `receipts`.
- [ ] Setelah simpan: toast "Transaksi tersimpan", kembali ke halaman sebelumnya, angka di Beranda/Anggaran ikut berubah.

**F5. Daftar transaksi**
- [ ] Default bulan berjalan; filter Bulan, Anggota, Dompet, Kategori; pencarian teks di keterangan/catatan.
- [ ] HP: dikelompokkan per hari ("Hari ini · 14 Des 2026", "Kemarin · …") dengan total harian; tiap baris: ikon kategori berwarna, keterangan, "Dompet · Anggota · Jam", nominal berwarna.
- [ ] Transfer tampil "BCA → GoPay" dengan warna biru, tanpa tanda +/−.
- [ ] Desktop: tabel Tanggal · Keterangan · Kategori · Dompet · Anggota · Nominal; klik baris membuka panel "Detail Transaksi" di kanan (catatan, foto struk, tombol Ubah dan Hapus).
- [ ] Ubah dan hapus (dengan konfirmasi) hanya untuk pembuat transaksi atau pemilik keluarga. Menghapus transaksi juga menghapus foto struknya.
- [ ] Muat bertahap (50 baris per halaman, "Muat lebih banyak").

**F6. Beranda**
- [ ] Sapaan "Halo, {nama}" dan nama keluarga.
- [ ] Kartu Kekayaan Bersih: total, persen dan nominal perubahan bulan ini, grafik mini 6 bulan (HP).
- [ ] Ringkasan bulan: Pemasukan, Pengeluaran (desktop: "% dari pemasukan"), Sisa.
- [ ] Desktop: grafik "Tren Pemasukan vs Pengeluaran" 12 bulan.
- [ ] Donut "Pengeluaran Kategori" bulan ini (5 kategori teratas + "Lainnya") dengan total di tengah.
- [ ] Kartu insight (lihat rumus), disembunyikan jika tidak ada data.
- [ ] Kartu dompet.
- [ ] Transaksi Terbaru (5 terakhir) + "Semua".
- [ ] "Tagihan Mendatang": di Tahap 1 disembunyikan; tampil mulai Tahap 2.
- [ ] Tombol mata (visibility) menyembunyikan semua nominal menjadi `Rp•••••`; pilihan disimpan di localStorage.
- [ ] Pemilih bulan di top bar desktop mengubah bulan yang ditampilkan.
- [ ] Keadaan kosong: keluarga baru tanpa transaksi melihat ajakan "Catat transaksi pertama".

**F7. Anggaran**
- [ ] Atur anggaran per kategori pengeluaran per bulan; tombol "Salin dari bulan lalu".
- [ ] Tiap kategori: ikon, nama, "terpakai / anggaran", persen, progress bar, status (lihat rumus).
- [ ] Urutan: persen pemakaian tertinggi dulu.
- [ ] Bagian "Alokasi Gaji Bulanan" / "Amplop Alokasi Gaji": total pemasukan bulan ini, 4 amplop (Kebutuhan 50%, Tabungan 20%, Investasi 20%, Keinginan 10%) dengan alokasi dan sisa.
- [ ] Pemilik bisa mengubah persen alokasi (total harus 100%).
- [ ] Setiap kategori bisa diberi bucket alokasi di Pengaturan → Kategori.

**F8. Lainnya & pengaturan**
- [ ] Halaman Lainnya (HP/tablet) sesuai desain: kartu keluarga (nama, daftar anggota), menu ke semua fitur.
- [ ] Pengaturan: ubah nama tampilan, ubah password, nama keluarga (pemilik), logout.
- [ ] Kelola kategori (khusus pemilik): tambah, ubah nama/ikon/warna/bucket, arsipkan.

### Tahap 2

**F9. Investasi (input manual)**
- [ ] Total Nilai Portofolio, Total Keuntungan (Rp dan %), Modal Pokok.
- [ ] Donut Alokasi Aset per jenis (Reksa Dana, Saham, Emas, Deposito, …).
- [ ] Daftar Kepemilikan Aset: nama produk, jenis, unit/lot/gram, nilai saat ini, imbal hasil % (hijau/merah).
- [ ] Tombol Beli / Jual: mencatat trade; opsi otomatis membuat transfer dari dompet bank ke dompet investasi (atau sebaliknya).
- [ ] "Perbarui nilai": input nilai terkini per produk; tersimpan di riwayat. Grafik "Riwayat Nilai Portofolio" 6 bulan dari riwayat itu.
- [ ] Khusus emas berjumlah gram, "Perbarui nilai" punya pilihan "Harga emas hari ini": nilai = gram × harga beli kembali per gram dari acuan yang dipilih (Antam, UBS, atau Galeri 24; data dari Logam Mulia API pihak ketiga, hanya perkiraan). Kartu aset menulis dasar nilainya ("Harga beli kembali Antam (Aneka Logam), 17 Des 2026") atau "diisi manual".
- [ ] Saldo dompet bertipe Investasi = kas belum diinvestasikan + nilai holding (rumus di §7). Halaman Investasi dan kartu dompet menampilkan "Nilai investasi" dan "Kas belum diinvestasikan"; kas minus memberi peringatan, tidak diblokir.

**F9b. Tanya AI (di luar rencana awal)**
- [ ] Pemilik menyimpan kunci API Google Gemini atau OpenAI di Pengaturan → Tanya AI (terenkripsi di server, tidak pernah dikirim ke browser; hanya 4 karakter terakhir yang tampil). Semua anggota bisa bertanya lewat tombol "Tanya AI".
- [ ] AI hanya membaca data lewat alat baca-saja sesuai pertanyaan (ringkasan bulan, anggaran, dompet, transaksi, investasi, target, tagihan, utang) dan hanya menjawab soal keuangan keluarga atau cara memakai aplikasi; di luar itu menolak.
- [ ] Batas pertanyaan per hari per keluarga (bawaan 30, dapat diatur pemilik, boleh tanpa batas). Error dari penyedia (kunci salah, saldo habis, terlalu sering, gangguan, dll.) ditampilkan dengan bahasa awam beserta langkahnya.
- [ ] Data keuangan dikirim ke pihak ketiga (penyedia AI) hanya saat ada yang bertanya; riwayat obrolan tidak disimpan. Pengaturan AI tidak ikut backup.

**F10. Target tabungan**
- [ ] Total Terkumpul + jumlah target aktif.
- [ ] Kartu tiap target: ikon, nama, target tanggal, terkumpul / target, persen (cincin progres), "Saran nabung: RpX/bln".
- [ ] Tambah target; tambah setoran (opsional membuat transfer ke dompet tabungan); tandai selesai.

**F11. Tagihan mendatang**
- [ ] Daftar tagihan rutin (Listrik PLN, SPP, Internet, …) dengan "Jatuh tempo 20 Des".
- [ ] Tombol "Bayar" membuat transaksi pengeluaran dengan data tagihan, lalu memajukan `next_due_date`.
- [ ] Beranda menampilkan 3 tagihan terdekat; ≤ 3 hari lagi berwarna oranye, lewat jatuh tempo merah.
- [ ] Ikon notifikasi di top bar menampilkan jumlah tagihan ≤ 3 hari lagi (notifikasi dalam aplikasi saja).

**F12. Laporan**
- [ ] Laporan bulanan dan tahunan: pemasukan, pengeluaran, sisa, per kategori, per anggota, per dompet.
- [ ] Perbandingan dengan periode sebelumnya.
- [ ] Ekspor CSV.

### Tahap 3

**F13. Utang & piutang** — catat utang/piutang, cicilan pembayaran, sisa, jatuh tempo; masuk ke perhitungan kekayaan bersih.
**F14. Zakat & sedekah** — kalkulator zakat maal (2,5% dari harta yang mencapai nisab 85 gram emas, harga emas diisi manual) dan zakat fitrah; catatan pembayaran zakat, sedekah, infak; total per tahun.
**F15. Impor & backup** — impor transaksi dari CSV (dengan pemetaan kolom dan pratinjau); ekspor semua data keluarga ke JSON/CSV; impor ulang dari backup JSON.
**F16. PWA** — manifest, ikon, bisa dipasang di layar utama HP, layar offline sederhana ("Tidak ada koneksi").

---

## 10. Kebutuhan non-fungsional

- **Keamanan**: RLS di semua tabel; semua Server Action memvalidasi input dengan zod; tidak ada secret key di kode client; storage struk privat (signed URL 1 jam). RLS dianggap batas keamanan utama: setiap aturan hak akses di PRD (peran, siapa boleh ubah apa) harus tetap berlaku walau user memanggil Supabase langsung dari browser dengan publishable key — UI yang menyembunyikan tombol bukan pengaman. Uji RLS ditulis sebagai skrip SQL/tes otomatis (2 keluarga, pemilik vs anggota) di `supabase/tests/`.
- **Kinerja**: Beranda tampil < 2 detik di 4G; query agregat memakai index `(family_id, occurred_at)`; jika lambat, pindahkan agregat ke fungsi SQL (RPC).
- **Aksesibilitas**: kontras AA, target sentuh ≥ 44px, label untuk semua input dan tombol ikon.
- **Bahasa**: seluruh teks UI dalam Bahasa Indonesia; pesan error ramah.
- **Biaya**: muat di paket gratis Supabase dan Vercel Hobby untuk 1 keluarga. Catatan: proyek Supabase gratis dijeda setelah ±1 minggu tanpa aktivitas.
- **Browser**: Chrome/Safari/Edge versi terbaru, Safari iOS 16+.

---

## 11. Metrik keberhasilan

- Keluarga mencatat ≥ 80% transaksi harian selama 1 bulan pertama.
- Waktu catat transaksi di HP median ≤ 10 detik.
- Tidak ada kebocoran data antar keluarga (uji RLS lulus).

---

## 12. Pertanyaan terbuka

1. Apakah anak (Raka) nanti juga butuh login sendiri dengan akses terbatas? (Saat ini: tidak.)
2. Apakah satu user perlu bisa ikut lebih dari satu keluarga (mis. keluarga inti + orang tua)? (Saat ini: tidak.)
3. "Paket Keluarga" di halaman Lainnya: apakah akan ada paket berbayar? (Saat ini: teks statis saja.)
4. Domain sendiri atau cukup `*.vercel.app`?
5. Pengalihan kepemilikan keluarga (mis. pemilik ingin menyerahkan ke pasangan) dan anggota keluar dari keluarga sendiri. (Saat ini: tidak ada; hanya pemilik yang bisa menghapus anggota.)
6. Hapus akun / hapus keluarga beserta semua datanya (relevan untuk privasi). (Saat ini: tidak ada di MVP; minimal sediakan ekspor di Tahap 3.)
7. ~~Tahap 2: saldo dompet investasi vs nilai holding.~~ **Diputuskan (v1.2):** saldo dompet investasi = kas belum diinvestasikan + nilai holding (lihat rumus di §7).
