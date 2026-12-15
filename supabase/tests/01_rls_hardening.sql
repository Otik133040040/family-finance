-- Uji RLS & integritas (PRD §2, §7.1, §10, F2). Dijalankan oleh `npm run test:db` di dalam
-- transaksi yang selalu di-rollback. Setiap aturan diuji sebagai user `authenticated` dengan
-- klaim JWT palsu, persis seperti panggilan dari browser memakai publishable key.
--
-- Keluarga A: Budi (pemilik), Sari (anggota login), Raka (anak, tanpa login).
-- Keluarga B: Bayu (pemilik). User C: belum punya keluarga (uji batas percobaan gabung).

-- ---------------------------------------------------------------- helper
create schema tests;
grant usage on schema tests to authenticated;

create function tests.login(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

create function tests.ok(cond boolean, label text) returns void language plpgsql as $$
begin
  if not coalesce(cond, false) then raise exception 'GAGAL: %', label; end if;
  raise notice 'ok  %', label;
end $$;

create function tests.throws(sql text, label text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    raise notice 'ok  % → ditolak: %', label, sqlerrm;
    return;
  end;
  raise exception 'GAGAL (seharusnya ditolak): %', label;
end $$;

create function tests.rows(sql text, expected int, label text) returns void language plpgsql as $$
declare
  n int;
begin
  execute sql;
  get diagnostics n = row_count;
  perform tests.ok(n = expected, format('%s (baris: %s)', label, n));
end $$;

create function tests.id(name text) returns uuid language sql stable as $$
  select current_setting('test.' || name)::uuid
$$;

-- ---------------------------------------------------------------- fixture
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'budi@test.local'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'sari@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bayu@test.local'),
  ('cccccccc-0000-0000-0000-000000000001', 'cici@test.local');

select tests.login('aaaaaaaa-0000-0000-0000-000000000001');
select set_config('test.fam_a', public.create_family('Keluarga A', 'Budi')::text, true);
select tests.login('bbbbbbbb-0000-0000-0000-000000000001');
select set_config('test.fam_b', public.create_family('Keluarga B', 'Bayu')::text, true);
reset role;

select set_config('test.code_a', (select invite_code from public.families where id = tests.id('fam_a')), true);
select set_config('test.wallet_b_kas', (select id::text from public.wallets where family_id = tests.id('fam_b')), true);

-- Sari gabung dengan kode huruf kecil (tidak peka huruf besar/kecil).
select tests.login('aaaaaaaa-0000-0000-0000-000000000002');
select tests.ok(public.join_family(lower(current_setting('test.code_a')), 'Sari') = tests.id('fam_a'),
                'F2: gabung keluarga dengan kode huruf kecil');

-- Budi menyiapkan anak tanpa login dan dompet.
select tests.login('aaaaaaaa-0000-0000-0000-000000000001');
with ins as (insert into public.members (family_id, display_name) values (tests.id('fam_a'), 'Raka') returning id)
select set_config('test.raka', id::text, true) from ins;
with ins as (insert into public.wallets (family_id, name, type, opening_balance)
               values (tests.id('fam_a'), 'BCA', 'bank', 1000000) returning id)
select set_config('test.bca', id::text, true) from ins;
with ins as (insert into public.wallets (family_id, name, type, opening_balance)
               values (tests.id('fam_a'), 'Kosong', 'ewallet', 0) returning id)
select set_config('test.kosong', id::text, true) from ins;
reset role;

select set_config('test.makan', (select id::text from public.categories
  where family_id = tests.id('fam_a') and name = 'Makan & Minum'), true);
select set_config('test.gaji', (select id::text from public.categories
  where family_id = tests.id('fam_a') and name = 'Gaji'), true);
select set_config('test.sari', (select id::text from public.members
  where user_id = 'aaaaaaaa-0000-0000-0000-000000000002'), true);
select set_config('test.budi', (select id::text from public.members
  where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'), true);

-- ---------------------------------------------------------------- 1. peran anggota
select tests.login('aaaaaaaa-0000-0000-0000-000000000002');  -- Sari
select tests.throws($$update public.members set role = 'owner' where id = tests.id('sari')$$,
                    'F2: anggota mengubah perannya menjadi owner');
select tests.throws($$update public.members set family_id = tests.id('fam_b') where id = tests.id('sari')$$,
                    'anggota memindahkan dirinya ke keluarga lain');
select tests.throws($$update public.members set user_id = null where id = tests.id('sari')$$,
                    'anggota mengubah user_id');
select tests.rows($$update public.members set display_name = 'Diubah Sari' where id = tests.id('budi')$$, 0,
                  'anggota mengubah nama anggota lain');
select tests.rows($$update public.members set display_name = 'Sari W', avatar_color = 'orange' where id = tests.id('sari')$$, 1,
                  'anggota mengubah nama & warna miliknya');

select tests.login('aaaaaaaa-0000-0000-0000-000000000001');  -- Budi
select tests.throws($$update public.members set role = 'member' where id = tests.id('budi')$$,
                    'pemilik menurunkan perannya sendiri');
select tests.throws($$insert into public.members (family_id, display_name, role) values (tests.id('fam_a'), 'X', 'owner')$$,
                    'pemilik menambah anggota sebagai owner kedua');
select tests.rows($$delete from public.members where id = tests.id('budi')$$, 0,
                  'pemilik menghapus dirinya sendiri');
select tests.rows($$update public.members set display_name = 'Raka Putra' where id = tests.id('raka')$$, 1,
                  'pemilik mengganti nama anak');

-- ---------------------------------------------------------------- 2. dompet & kategori khusus pemilik
select tests.login('aaaaaaaa-0000-0000-0000-000000000002');  -- Sari
select tests.throws($$insert into public.wallets (family_id, name, type) values (tests.id('fam_a'), 'OVO', 'ewallet')$$,
                    'anggota menambah dompet');
select tests.rows($$update public.wallets set opening_balance = 999 where id = tests.id('bca')$$, 0,
                  'anggota mengubah saldo awal dompet');
select tests.throws($$insert into public.categories (family_id, name, kind) values (tests.id('fam_a'), 'Kopi', 'expense')$$,
                    'anggota menambah kategori');
select tests.rows($$update public.categories set name = 'Jajan' where id = tests.id('makan')$$, 0,
                  'anggota mengubah kategori');
select tests.ok((select count(*) from public.wallets where family_id = tests.id('fam_a')) = 3,
                'anggota tetap bisa melihat dompet keluarga');

-- ---------------------------------------------------------------- 3. transaksi
-- Sari mencatat pengeluaran hari ini.
with ins as (insert into public.transactions (family_id, type, amount, wallet_id, category_id, member_id)
               values (tests.id('fam_a'), 'expense', 50000, tests.id('bca'), tests.id('makan'), tests.id('sari'))
               returning id)
select set_config('test.tx_sari', id::text, true) from ins;
select tests.ok((select created_by from public.transactions where id = tests.id('tx_sari'))
                = 'aaaaaaaa-0000-0000-0000-000000000002', 'created_by terisi otomatis');
select tests.throws($$update public.transactions set created_by = 'aaaaaaaa-0000-0000-0000-000000000001' where id = tests.id('tx_sari')$$,
                    'created_by diubah setelah dibuat');
select tests.throws($$update public.transactions set family_id = tests.id('fam_b') where id = tests.id('tx_sari')$$,
                    'family_id transaksi diubah');
select tests.throws($$insert into public.transactions (family_id, type, amount, wallet_id, category_id)
                      values (tests.id('fam_a'), 'expense', 1000000000000, tests.id('bca'), tests.id('makan'))$$,
                    'nominal melebihi Rp999.999.999.999');
select tests.throws($$insert into public.transactions (family_id, type, amount, wallet_id, category_id, occurred_at)
                      values (tests.id('fam_a'), 'expense', 1000, tests.id('bca'), tests.id('makan'), now() + interval '1 day')$$,
                    'tanggal di masa depan');
select tests.throws($$insert into public.transactions (family_id, type, amount, wallet_id, category_id)
                      values (tests.id('fam_a'), 'expense', 1000, tests.id('bca'), tests.id('gaji'))$$,
                    'kategori pemasukan dipakai untuk pengeluaran');
select tests.throws($$insert into public.transactions (family_id, type, amount, wallet_id, to_wallet_id)
                      values (tests.id('fam_a'), 'transfer', 1000, tests.id('bca'), tests.id('bca'))$$,
                    'transfer ke dompet yang sama');

-- Budi mencatat gaji bulan lalu (untuk uji riwayat kekayaan bersih).
select tests.login('aaaaaaaa-0000-0000-0000-000000000001');
with ins as (insert into public.transactions (family_id, type, amount, wallet_id, category_id, member_id, occurred_at)
               values (tests.id('fam_a'), 'income', 2000000, tests.id('bca'), tests.id('gaji'), tests.id('budi'),
                       ((date_trunc('month', now() at time zone 'Asia/Jakarta') - interval '15 days') + interval '12 hours')
                         at time zone 'Asia/Jakarta')
               returning id)
select set_config('test.tx_budi', id::text, true) from ins;
select tests.rows($$update public.transactions set note = 'dicek Budi' where id = tests.id('tx_sari')$$, 1,
                  'pemilik mengubah transaksi anggota');

select tests.login('aaaaaaaa-0000-0000-0000-000000000002');  -- Sari
select tests.rows($$update public.transactions set note = 'x' where id = tests.id('tx_budi')$$, 0,
                  'anggota mengubah transaksi orang lain');
select tests.rows($$delete from public.transactions where id = tests.id('tx_budi')$$, 0,
                  'anggota menghapus transaksi orang lain');
select tests.rows($$update public.transactions set note = 'makan siang' where id = tests.id('tx_sari')$$, 1,
                  'anggota mengubah transaksinya sendiri');

-- ---------------------------------------------------------------- 4. hapus anggota
select tests.login('aaaaaaaa-0000-0000-0000-000000000001');  -- Budi
select tests.throws($$delete from public.members where id = tests.id('sari')$$,
                    'F2: menghapus anggota yang punya transaksi');
select tests.rows($$delete from public.members where id = tests.id('raka')$$, 1,
                  'menghapus anggota tanpa transaksi');

-- ---------------------------------------------------------------- 5. alokasi & keluarga
select tests.throws($$update public.families set allocation = '{"kebutuhan":50,"tabungan":20,"investasi":10,"keinginan":10}' where id = tests.id('fam_a')$$,
                    'alokasi total 90%');
select tests.throws($$update public.families set allocation = '{"kebutuhan":50,"tabungan":20,"investasi":20,"keinginan":10,"lain":0}' where id = tests.id('fam_a')$$,
                    'alokasi dengan kunci tambahan');
select tests.throws($$update public.families set allocation = '{"kebutuhan":50.5,"tabungan":19.5,"investasi":20,"keinginan":10}' where id = tests.id('fam_a')$$,
                    'alokasi bukan bilangan bulat');
select tests.rows($$update public.families set allocation = '{"kebutuhan":40,"tabungan":30,"investasi":20,"keinginan":10}' where id = tests.id('fam_a')$$, 1,
                  'pemilik mengubah alokasi valid');
select tests.throws($$update public.families set invite_code = 'AAAAAAAA' where id = tests.id('fam_a')$$,
                    'kode undangan diubah langsung (harus lewat RPC)');

select tests.login('aaaaaaaa-0000-0000-0000-000000000002');  -- Sari
select tests.rows($$update public.families set name = 'Diubah' where id = tests.id('fam_a')$$, 0,
                  'anggota mengubah nama keluarga');

-- ---------------------------------------------------------------- 6. kategori
select tests.login('aaaaaaaa-0000-0000-0000-000000000001');  -- Budi
select tests.throws($$update public.categories set kind = 'income', bucket = null where id = tests.id('makan')$$,
                    'mengubah jenis kategori yang sudah dipakai');
with ins as (insert into public.categories (family_id, name, kind) values (tests.id('fam_a'), 'Kopi', 'expense') returning id)
select set_config('test.cat_baru', id::text, true) from ins;
select tests.rows($$update public.categories set kind = 'income' where id = tests.id('cat_baru')$$, 1,
                  'mengubah jenis kategori yang belum dipakai');
select tests.throws($$insert into public.categories (family_id, name, kind, bucket) values (tests.id('fam_a'), 'Bonus 2', 'income', 'tabungan')$$,
                    'bucket alokasi pada kategori pemasukan');
select tests.throws($$insert into public.categories (family_id, name, kind, color) values (tests.id('fam_a'), 'Ungu', 'expense', 'purple')$$,
                    'warna kategori di luar daftar');

-- ---------------------------------------------------------------- 7. arsip dompet
select tests.throws($$update public.wallets set is_archived = true where id = tests.id('bca')$$,
                    'mengarsipkan dompet yang masih bersaldo');
select tests.rows($$update public.wallets set is_archived = true where id = tests.id('kosong')$$, 1,
                  'mengarsipkan dompet bersaldo Rp0');
select tests.throws($$insert into public.transactions (family_id, type, amount, wallet_id, category_id)
                      values (tests.id('fam_a'), 'expense', 1000, tests.id('kosong'), tests.id('makan'))$$,
                    'transaksi baru ke dompet terarsip');
select tests.rows($$update public.transactions set note = 'masih boleh' where id = tests.id('tx_sari')$$, 1,
                  'mengubah transaksi lama tetap boleh');

select tests.login('bbbbbbbb-0000-0000-0000-000000000001');  -- Bayu, hanya punya dompet Kas
select tests.throws($$update public.wallets set is_archived = true where id = tests.id('wallet_b_kas')$$,
                    'F3: mengarsipkan dompet aktif terakhir');
select tests.throws($$delete from public.wallets where id = tests.id('wallet_b_kas')$$,
                    'menghapus dompet aktif terakhir');

-- ---------------------------------------------------------------- 8. isolasi antar keluarga
select tests.login('aaaaaaaa-0000-0000-0000-000000000001');  -- Budi (keluarga A)
select tests.ok((select count(*) from public.families where id = tests.id('fam_b')) = 0, 'F2: keluarga A tidak melihat keluarga B');
select tests.ok((select count(*) from public.members where family_id = tests.id('fam_b')) = 0, 'tidak melihat anggota keluarga B');
select tests.ok((select count(*) from public.wallets where family_id = tests.id('fam_b')) = 0, 'tidak melihat dompet keluarga B');
select tests.ok((select count(*) from public.categories where family_id = tests.id('fam_b')) = 0, 'tidak melihat kategori keluarga B');
select tests.ok((select count(*) from public.wallet_balances where family_id = tests.id('fam_b')) = 0, 'tidak melihat saldo keluarga B');
select tests.rows($$update public.wallets set name = 'Dibajak' where id = tests.id('wallet_b_kas')$$, 0,
                  'mengubah dompet keluarga B');
select tests.throws($$insert into public.transactions (family_id, type, amount, wallet_id, category_id)
                      values (tests.id('fam_b'), 'expense', 1000, tests.id('wallet_b_kas'),
                              (select id from public.categories where family_id = tests.id('fam_a') and name = 'Makan & Minum'))$$,
                    'mencatat transaksi ke keluarga B');
select tests.throws($$insert into public.transactions (family_id, type, amount, wallet_id, category_id)
                      values (tests.id('fam_a'), 'expense', 1000, tests.id('wallet_b_kas'), tests.id('makan'))$$,
                    'memakai dompet keluarga B di transaksi keluarga A');

select tests.login('bbbbbbbb-0000-0000-0000-000000000001');  -- Bayu
select tests.ok((select count(*) from public.transactions) = 0, 'keluarga B tidak melihat transaksi keluarga A');

-- ---------------------------------------------------------------- 9. batas percobaan gabung
select tests.login('cccccccc-0000-0000-0000-000000000001');  -- Cici
select tests.ok(public.join_family('SALAH000', 'Cici') is null, 'kode salah mengembalikan NULL');
select tests.ok(count(*) = 9 and bool_and(r is null), 'sembilan kode salah berikutnya')
from (select public.join_family('SALAH' || g, 'Cici') as r from generate_series(1, 9) g) s;
select tests.throws($$select public.join_family(current_setting('test.code_a'), 'Cici')$$,
                    'percobaan ke-11 dalam 1 jam diblokir walau kodenya benar');
select tests.ok((select count(*) from public.members where display_name = 'Cici') = 0, 'Cici tidak bergabung');
select tests.throws($$select * from public.join_attempts$$, 'tabel join_attempts tidak bisa dibaca client');

-- ---------------------------------------------------------------- 10. riwayat kekayaan bersih
-- Keluarga A: saldo awal BCA 1.000.000 (+ Kas 0, Kosong 0 terarsip), gaji bulan lalu +2.000.000,
-- makan bulan ini −50.000.
select tests.login('aaaaaaaa-0000-0000-0000-000000000001');
select tests.ok(array_agg(net_worth order by month) = array[3000000, 2950000]::bigint[],
                'net_worth_series(2): bulan lalu 3.000.000, bulan ini 2.950.000')
from public.net_worth_series(2);
select tests.ok(array_agg(income order by month) = array[2000000, 0]::bigint[]
                and array_agg(expense order by month) = array[0, 50000]::bigint[],
                'monthly_totals(2): pemasukan & pengeluaran per bulan')
from public.monthly_totals(2);
select tests.ok(count(*) = 12, 'monthly_totals default 12 bulan') from public.monthly_totals();
select tests.ok((select balance from public.wallet_balances where wallet_id = tests.id('bca')) = 2950000,
                'saldo BCA = 1.000.000 + 2.000.000 − 50.000');

select tests.login('bbbbbbbb-0000-0000-0000-000000000001');
select tests.ok(array_agg(net_worth) = array[0, 0]::bigint[], 'RPC keluarga B tidak memuat data keluarga A')
from public.net_worth_series(2);

reset role;
