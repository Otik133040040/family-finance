-- Tagihan: isolasi antar keluarga, referensi, dan bayar (0004).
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
  ('aaaaaaaa-0000-0000-0000-000000000004', 'a4@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000004', 'b4@test.local');
select tests.login('aaaaaaaa-0000-0000-0000-000000000004');
select set_config('test.a', public.create_family('Keluarga A', 'Ayu')::text, true);
reset role;
select tests.login('bbbbbbbb-0000-0000-0000-000000000004');
select set_config('test.b', public.create_family('Keluarga B', 'Beni')::text, true);
reset role;

select set_config('test.wallet_a', (select id::text from public.wallets where family_id = current_setting('test.a')::uuid), true),
       set_config('test.cat_a', (select id::text from public.categories where family_id = current_setting('test.a')::uuid and name = 'Tagihan & Utilitas'), true),
       set_config('test.income_a', (select id::text from public.categories where family_id = current_setting('test.a')::uuid and name = 'Gaji'), true),
       set_config('test.member_a', (select id::text from public.members where family_id = current_setting('test.a')::uuid), true);

select tests.login('aaaaaaaa-0000-0000-0000-000000000004');
insert into public.bills (family_id, name, category_id, wallet_id, amount, due_day, recurrence, next_due_date)
values (current_setting('test.a')::uuid, 'Listrik', current_setting('test.cat_a')::uuid,
        current_setting('test.wallet_a')::uuid, 485000, 20, 'monthly', '2026-12-20');
select set_config('test.bill', (select id::text from public.bills where name = 'Listrik'), true);

select tests.throws(format(
  'insert into public.bills (family_id, name, category_id, amount, due_day, next_due_date) values (%L, ''x'', %L, 1, 1, current_date)',
  current_setting('test.a'), current_setting('test.income_a')), 'kategori pemasukan untuk tagihan');
select tests.throws(format(
  'insert into public.bills (family_id, name, amount, due_day, next_due_date) values (%L, ''x'', 0, 1, current_date)',
  current_setting('test.a')), 'nominal tagihan 0');
select tests.throws(format(
  'insert into public.bills (family_id, name, amount, due_day, next_due_date) values (%L, ''x'', 1, 32, current_date)',
  current_setting('test.a')), 'tanggal jatuh tempo 32');
reset role;

-- keluarga B
select tests.login('bbbbbbbb-0000-0000-0000-000000000004');
select tests.ok((select count(*) from public.bills) = 0, 'keluarga B tidak melihat tagihan A');
update public.bills set amount = 1 where id = current_setting('test.bill')::uuid;
delete from public.bills where id = current_setting('test.bill')::uuid;
select tests.throws(format(
  'insert into public.bills (family_id, name, amount, due_day, next_due_date) values (%L, ''x'', 1, 1, current_date)',
  current_setting('test.a')), 'menambah tagihan ke keluarga lain');
select tests.throws(format(
  'insert into public.bills (family_id, name, wallet_id, amount, due_day, next_due_date) values (%L, ''x'', %L, 1, 1, current_date)',
  current_setting('test.b'), current_setting('test.wallet_a')), 'dompet keluarga lain di tagihan');
select tests.throws(format(
  'select public.pay_bill(%L, ''2026-12-20'', ''2027-01-20'', 485000, %L, %L, %L, now())',
  current_setting('test.bill'), current_setting('test.wallet_a'), current_setting('test.cat_a'), current_setting('test.member_a')),
  'keluarga B membayar tagihan A');
reset role;
select tests.ok((select amount from public.bills where id = current_setting('test.bill')::uuid) = 485000,
  'tagihan A tidak berubah oleh keluarga B');

-- bayar
select tests.login('aaaaaaaa-0000-0000-0000-000000000004');
select tests.throws(format(
  'select public.pay_bill(%L, ''2026-12-20'', ''2027-01-20'', 485000, %L, %L, %L, now())',
  current_setting('test.bill'), current_setting('test.wallet_a'), current_setting('test.income_a'), current_setting('test.member_a')),
  'bayar dengan kategori pemasukan');
select tests.ok((select next_due_date from public.bills where id = current_setting('test.bill')::uuid) = '2026-12-20',
  'bayar yang gagal tidak memajukan jatuh tempo');

select public.pay_bill(current_setting('test.bill')::uuid, '2026-12-20', '2027-01-20', 500000,
  current_setting('test.wallet_a')::uuid, current_setting('test.cat_a')::uuid,
  current_setting('test.member_a')::uuid, now());
select tests.ok(
  (select count(*) from public.transactions where type = 'expense' and amount = 500000 and note = 'Listrik') = 1
  and (select next_due_date from public.bills where id = current_setting('test.bill')::uuid) = '2027-01-20',
  'bayar membuat pengeluaran dan memajukan jatuh tempo');
select tests.throws(format(
  'select public.pay_bill(%L, ''2026-12-20'', ''2027-01-20'', 500000, %L, %L, %L, now())',
  current_setting('test.bill'), current_setting('test.wallet_a'), current_setting('test.cat_a'), current_setting('test.member_a')),
  'bayar dua kali untuk jatuh tempo yang sama');

select public.pay_bill(current_setting('test.bill')::uuid, '2027-01-20', null, 500000,
  current_setting('test.wallet_a')::uuid, current_setting('test.cat_a')::uuid,
  current_setting('test.member_a')::uuid, now());
select tests.ok(not (select is_active from public.bills where id = current_setting('test.bill')::uuid),
  'tagihan sekali bayar dinonaktifkan');
reset role;

delete from public.transactions where family_id = current_setting('test.a')::uuid;
delete from public.families where id = current_setting('test.a')::uuid;
select tests.ok(not exists (select 1 from public.bills where family_id = current_setting('test.a')::uuid),
  'hapus keluarga meng-cascade tagihan');
