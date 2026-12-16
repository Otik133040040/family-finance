-- Backup: pulihkan ke keluarga kosong menghasilkan data yang sama; tidak menimpa; hanya pemilik (0009).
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
  ('aaaaaaaa-0000-0000-0000-000000000009', 'a9@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000009', 'b9@test.local');
select tests.login('aaaaaaaa-0000-0000-0000-000000000009');
select set_config('test.a', public.create_family('Keluarga A', 'Ayu')::text, true);
reset role;
select tests.login('bbbbbbbb-0000-0000-0000-000000000009');
select set_config('test.b', public.create_family('Keluarga B', 'Beni')::text, true);
reset role;

create function tests.export() returns jsonb language plpgsql as $f$
declare r jsonb := '{}'; n text; rows jsonb; f uuid := public.my_family_id();
begin
  foreach n in array array['members','wallets','categories','transactions','budgets','bills','investment_holdings',
    'investment_valuations','investment_trades','savings_goals','goal_contributions','debts','debt_payments',
    'zakat_settings','zakat_records'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from public.%I x where family_id = $1', n) into rows using f;
    r := r || jsonb_build_object(n, rows);
  end loop;
  return jsonb_build_object('version', 1, 'tables', r,
    'family', (select jsonb_build_object('name', name, 'allocation', allocation) from public.families where id = f));
end $f$;
-- ringkasan tanpa id, untuk membandingkan isi dua keluarga
create function tests.summary() returns text language sql as $f$
  select concat_ws('|',
    (select net_worth from public.net_worth_series(1)),
    (select string_agg(name || ':' || is_archived, ',' order by name) from public.wallets),
    (select count(*) from public.categories),
    (select string_agg(concat_ws(' ', t.type, t.amount, w.name, c.name, m.display_name), ',' order by t.amount, t.type)
       from public.transactions t join public.wallets w on w.id = t.wallet_id
       left join public.categories c on c.id = t.category_id left join public.members m on m.id = t.member_id),
    (select sum(amount) from public.budgets), (select count(*) from public.bills),
    (select sum(current_value) from public.investment_holdings), (select sum(amount) from public.investment_trades),
    (select sum(amount) from public.goal_contributions), (select sum(amount) from public.debt_payments),
    (select sum(amount) from public.zakat_records), (select gold_price from public.zakat_settings))
$f$;
grant execute on function tests.export(), tests.summary() to authenticated;

select tests.login('aaaaaaaa-0000-0000-0000-000000000009');
insert into public.members (family_id, display_name) values (current_setting('test.a')::uuid, 'Anak');
insert into public.wallets (family_id, name, type, opening_balance) values
  (current_setting('test.a')::uuid, 'BCA', 'bank', 10000000),
  (current_setting('test.a')::uuid, 'RDN', 'investment', 0),
  (current_setting('test.a')::uuid, 'Lama', 'cash', 0);
select set_config('test.bca', (select id::text from public.wallets where name = 'BCA'), true),
       set_config('test.cat', (select id::text from public.categories where name = 'Zakat & Sedekah'), true),
       set_config('test.kid', (select id::text from public.members where display_name = 'Anak'), true);
insert into public.transactions (family_id, type, amount, wallet_id, category_id, member_id)
values (current_setting('test.a')::uuid, 'expense', 100000, current_setting('test.bca')::uuid,
        current_setting('test.cat')::uuid, current_setting('test.kid')::uuid);
update public.wallets set is_archived = true where name = 'Lama';
insert into public.budgets (family_id, category_id, month, amount)
values (current_setting('test.a')::uuid, current_setting('test.cat')::uuid, '2026-12-01', 500000);
insert into public.bills (family_id, name, category_id, amount, due_day, next_due_date)
values (current_setting('test.a')::uuid, 'Air', current_setting('test.cat')::uuid, 1000, 1, current_date);
select set_config('test.h', public.add_holding((select id from public.wallets where name = 'RDN'), 'Emas', 'emas', 'gram', 1, 900, 1000, current_date)::text, true);
select public.record_trade(current_setting('test.h')::uuid, 'buy', 5000, 0, current_date, current_setting('test.bca')::uuid, null, now());
insert into public.savings_goals (family_id, name, target_amount, target_date) values (current_setting('test.a')::uuid, 'Umrah', 100, current_date);
select public.add_contribution((select id from public.savings_goals), 50, current_date, null, null, now());
insert into public.debts (family_id, direction, party, principal, debt_date, wallet_id)
values (current_setting('test.a')::uuid, 'utang', 'Bank', 7000, current_date, current_setting('test.bca')::uuid);
select public.pay_debt((select id from public.debts), 2000, current_date, current_setting('test.bca')::uuid,
  current_setting('test.cat')::uuid, current_setting('test.kid')::uuid, now());
insert into public.zakat_settings (family_id, gold_price) values (current_setting('test.a')::uuid, 1500000);
select public.record_zakat('infak', 700, current_date, null, null, null, null, now());

select set_config('test.backup', tests.export()::text, true),
       set_config('test.summary', tests.summary(), true);
select tests.throws(format('select public.restore_backup(%L::jsonb)', current_setting('test.backup')),
  'memulihkan ke keluarga yang sudah berisi data');
reset role;

select tests.login('bbbbbbbb-0000-0000-0000-000000000009');
select tests.throws('select public.restore_backup(''{"version":2,"tables":{}}''::jsonb)', 'versi backup tidak dikenal');
select tests.throws(format(
  'select public.restore_backup(jsonb_set(%L::jsonb, ''{tables,wallets}'', ''[]''))', current_setting('test.backup')),
  'backup menunjuk dompet yang tidak ada di dalamnya');
select tests.ok((select count(*) from public.wallets) = 1 and (select count(*) from public.transactions) = 0,
  'pemulihan yang gagal tidak meninggalkan apa pun');
select public.restore_backup(current_setting('test.backup')::jsonb);
select tests.ok(tests.summary() = current_setting('test.summary'), 'isi hasil pemulihan sama dengan aslinya');
select tests.ok((select count(*) from public.members) = 2
  and (select display_name from public.members where role = 'owner') = 'Beni', 'anggota: pemilik tetap, anak dibuat');
select tests.ok(not exists (select 1 from public.transactions where family_id <> current_setting('test.b')::uuid),
  'hanya data keluarga sendiri');
reset role;
select tests.ok((select count(*) from public.transactions where family_id = current_setting('test.a')::uuid) = 3,
  'data keluarga asal tidak berubah');
