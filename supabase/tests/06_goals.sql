-- Target tabungan: isolasi antar keluarga dan setoran (0006).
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
  ('aaaaaaaa-0000-0000-0000-000000000006', 'a6@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000006', 'b6@test.local');
select tests.login('aaaaaaaa-0000-0000-0000-000000000006');
select set_config('test.a', public.create_family('Keluarga A', 'Ayu')::text, true);
reset role;
select tests.login('bbbbbbbb-0000-0000-0000-000000000006');
select set_config('test.b', public.create_family('Keluarga B', 'Beni')::text, true);
reset role;

select tests.login('aaaaaaaa-0000-0000-0000-000000000006');
insert into public.wallets (family_id, name, type) values (current_setting('test.a')::uuid, 'Celengan', 'savings');
select set_config('test.cash', (select id::text from public.wallets where name = 'Kas'), true),
       set_config('test.save', (select id::text from public.wallets where name = 'Celengan'), true),
       set_config('test.member', (select id::text from public.members), true);
insert into public.savings_goals (family_id, name, target_amount, target_date, wallet_id)
values (current_setting('test.a')::uuid, 'Umrah', 60000000, current_date + 365, current_setting('test.save')::uuid);
select set_config('test.goal', (select id::text from public.savings_goals), true);

select public.add_contribution(current_setting('test.goal')::uuid, 500000, current_date,
  current_setting('test.member')::uuid, current_setting('test.cash')::uuid, now());
select public.add_contribution(current_setting('test.goal')::uuid, 250000, current_date,
  current_setting('test.member')::uuid, null, now());
select tests.ok((select sum(amount) from public.goal_contributions) = 750000, 'dua setoran tercatat');
select tests.ok(
  (select count(*) from public.transactions where type = 'transfer' and amount = 500000 and note = 'Setoran Umrah') = 1
  and (select count(*) from public.transactions) = 1, 'hanya setoran dengan sumber dana yang membuat transfer');
select tests.throws(format(
  'select public.add_contribution(%L, 1, current_date, null, %L, now())',
  current_setting('test.goal'), current_setting('test.save')), 'transfer ke dompet yang sama');
select tests.ok((select count(*) from public.goal_contributions) = 2, 'setoran gagal tidak tercatat');
select tests.throws(format(
  'insert into public.savings_goals (family_id, name, target_amount, target_date) values (%L, ''x'', 0, current_date)',
  current_setting('test.a')), 'target nominal 0');
update public.savings_goals set completed_at = now();
select tests.throws(format('select public.add_contribution(%L, 1, current_date, null, null, now())',
  current_setting('test.goal')), 'setor ke target selesai');
reset role;

select tests.login('bbbbbbbb-0000-0000-0000-000000000006');
select tests.ok((select count(*) from public.savings_goals) + (select count(*) from public.goal_contributions) = 0,
  'keluarga B tidak melihat target A');
select tests.throws(format('select public.add_contribution(%L, 1, current_date, null, null, now())',
  current_setting('test.goal')), 'keluarga B menyetor ke target A');
select tests.throws(format(
  'insert into public.goal_contributions (family_id, goal_id, amount, contributed_on) values (%L, %L, 1, current_date)',
  current_setting('test.b'), current_setting('test.goal')), 'setoran B menunjuk target A');
select tests.throws(format(
  'insert into public.savings_goals (family_id, name, target_amount, target_date, wallet_id) values (%L, ''x'', 1, current_date, %L)',
  current_setting('test.b'), current_setting('test.save')), 'dompet keluarga lain di target');
reset role;

delete from public.transactions where family_id = current_setting('test.a')::uuid;
delete from public.families where id = current_setting('test.a')::uuid;
select tests.ok(not exists (select 1 from public.savings_goals where family_id = current_setting('test.a')::uuid),
  'hapus keluarga meng-cascade target');
