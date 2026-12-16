-- Zakat & sedekah: pencatatan dan isolasi antar keluarga (0008).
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

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000008', 'a8@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000008', 'b8@test.local');
select tests.login('aaaaaaaa-0000-0000-0000-000000000008');
select set_config('test.a', public.create_family('Keluarga A', 'Ayu')::text, true);
reset role;
select tests.login('bbbbbbbb-0000-0000-0000-000000000008');
select set_config('test.b', public.create_family('Keluarga B', 'Beni')::text, true);
reset role;

select tests.login('aaaaaaaa-0000-0000-0000-000000000008');
select set_config('test.wallet', (select id::text from public.wallets), true),
       set_config('test.cat', (select id::text from public.categories where name = 'Zakat & Sedekah'), true),
       set_config('test.member', (select id::text from public.members), true);
insert into public.zakat_settings (family_id, gold_price) values (current_setting('test.a')::uuid, 1500000);

select public.record_zakat('sedekah', 100000, current_date, 'Masjid', current_setting('test.wallet')::uuid,
  current_setting('test.cat')::uuid, current_setting('test.member')::uuid, now());
select public.record_zakat('infak', 50000, current_date, null, null, null, null, now());
select tests.ok((select count(*) from public.zakat_records) = 2
  and (select count(*) from public.transactions where type = 'expense' and note = 'Sedekah · Masjid') = 1
  and (select count(*) from public.transactions) = 1, 'hanya catatan dengan dompet yang membuat pengeluaran');
update public.transactions set amount = 150000;
select tests.ok((select amount from public.zakat_records where kind = 'sedekah') = 150000, 'ubah transaksi: catatan ikut');
delete from public.transactions;
select tests.ok((select count(*) from public.zakat_records) = 1, 'hapus transaksi: catatan ikut terhapus');
select tests.throws(format('select public.record_zakat(''maal'', 1, current_date, null, %L, null, null, now())',
  current_setting('test.wallet')), 'pengeluaran tanpa kategori');
select tests.throws('select public.record_zakat(''lain'', 1, current_date, null, null, null, null, now())', 'jenis tidak dikenal');
reset role;

select tests.login('bbbbbbbb-0000-0000-0000-000000000008');
select tests.ok((select count(*) from public.zakat_records) + (select count(*) from public.zakat_settings) = 0,
  'keluarga B tidak melihat zakat A');
select tests.throws(format('insert into public.zakat_settings (family_id, gold_price) values (%L, 1)', current_setting('test.a')),
  'keluarga B mengubah harga emas A');
select tests.throws(format(
  'insert into public.zakat_records (family_id, kind, amount, paid_on) values (%L, ''infak'', 1, current_date)',
  current_setting('test.a')), 'menambah catatan ke keluarga lain');
select tests.throws(format('select public.record_zakat(''infak'', 1, current_date, null, %L, %L, null, now())',
  current_setting('test.wallet'), current_setting('test.cat')), 'memakai dompet keluarga A');
reset role;

delete from public.families where id = current_setting('test.a')::uuid;
select tests.ok(not exists (select 1 from public.zakat_records where family_id = current_setting('test.a')::uuid),
  'hapus keluarga meng-cascade zakat');
