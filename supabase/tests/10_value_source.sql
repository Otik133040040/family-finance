-- Dasar nilai aset: tersimpan saat sinkron harga, terhapus saat nilai berubah dengan cara lain (0010).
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
  ('aaaaaaaa-0000-0000-0000-000000000010', 'a10@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000010', 'b10@test.local');
create function tests.src() returns text language sql as $f$ select value_source from public.investment_holdings $f$;
grant execute on function tests.src() to authenticated;

select tests.login('aaaaaaaa-0000-0000-0000-000000000010');
select set_config('test.a', public.create_family('Keluarga A', 'Ayu')::text, true);
reset role;
select tests.login('bbbbbbbb-0000-0000-0000-000000000010');
select set_config('test.b', public.create_family('Keluarga B', 'Beni')::text, true);
reset role;

select tests.login('aaaaaaaa-0000-0000-0000-000000000010');
insert into public.wallets (family_id, name, type, opening_balance) values
  (current_setting('test.a')::uuid, 'BCA', 'bank', 10000000),
  (current_setting('test.a')::uuid, 'Emas', 'investment', 0);
select set_config('test.bank', (select id::text from public.wallets where name = 'BCA'), true),
       set_config('test.member', (select id::text from public.members), true);
select set_config('test.h', public.add_holding((select id from public.wallets where name = 'Emas'), 'Emas', 'emas', 'gram', 2, 4000000, 4000000, current_date)::text, true);

select tests.ok(tests.src() is null, 'aset baru: tanpa dasar nilai (manual)');

select public.set_holding_value(current_setting('test.h')::uuid, 4400000, current_date, 'Harga beli kembali Antam (Aneka Logam), 17 Des 2026');
select tests.ok(tests.src() like 'Harga beli kembali Antam%' and (select current_value from public.investment_holdings) = 4400000,
  'sinkron harga: nilai & dasar tersimpan');

select public.set_holding_value(current_setting('test.h')::uuid, 4500000, current_date, 'Harga beli kembali Antam (Aneka Logam), 17 Des 2026');
select tests.ok(tests.src() is not null and (select current_value from public.investment_holdings) = 4500000,
  'sinkron ulang dengan dasar yang sama: dasar tetap ada');

select public.set_holding_value(current_setting('test.h')::uuid, 100, current_date - 5, null);
select tests.ok(tests.src() is not null and (select current_value from public.investment_holdings) = 4500000,
  'mengisi nilai tanggal lama tidak menghapus dasar nilai terbaru');

select public.record_trade(current_setting('test.h')::uuid, 'buy', 100000, 0, current_date,
  current_setting('test.bank')::uuid, current_setting('test.member')::uuid, now());
select tests.ok(tests.src() is null, 'beli lagi: nilai berubah, dasar dihapus');

select public.set_holding_value(current_setting('test.h')::uuid, 4400000, current_date, 'Harga beli kembali UBS (Galeri 24), 17 Des 2026');
select public.set_holding_value(current_setting('test.h')::uuid, 4300000, current_date);
select tests.ok(tests.src() is null, 'isi manual: dasar dihapus');

select public.set_holding_value(current_setting('test.h')::uuid, 4400000, current_date, 'x');
update public.investment_holdings set current_value = 1;
select tests.ok(tests.src() is null, 'ubah nilai langsung: dasar dihapus');

select tests.throws(format(
  'select public.set_holding_value(%L, 1, current_date, %L)', current_setting('test.h'), repeat('a', 81)),
  'dasar nilai lebih dari 80 karakter');
select tests.throws('update public.investment_holdings set value_source = ''''', 'dasar nilai kosong');
reset role;

select tests.login('bbbbbbbb-0000-0000-0000-000000000010');
select tests.throws(format(
  'select public.set_holding_value(%L, 1, current_date, ''palsu'')', current_setting('test.h')),
  'keluarga B mengisi dasar nilai aset A');
reset role;
select tests.ok((select current_value from public.investment_holdings where id = current_setting('test.h')::uuid) = 1, 'aset A tidak berubah oleh keluarga B');
