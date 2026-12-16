-- Investasi: isolasi antar keluarga, kas & nilai, kekayaan bersih (0005).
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
  ('aaaaaaaa-0000-0000-0000-000000000005', 'a5@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000005', 'b5@test.local');
create function tests.net() returns bigint language sql as
  $f$ select net_worth from public.net_worth_series(1) $f$;
create function tests.cash() returns bigint language sql as
  $f$ select b.balance + coalesce(i.cash_change, 0) from public.wallet_balances b
      left join public.investment_wallets i using (wallet_id) where b.wallet_id = current_setting('test.inv')::uuid $f$;
grant execute on function tests.net(), tests.cash() to authenticated;

select tests.login('aaaaaaaa-0000-0000-0000-000000000005');
select set_config('test.a', public.create_family('Keluarga A', 'Ayu')::text, true);
reset role;
select tests.login('bbbbbbbb-0000-0000-0000-000000000005');
select set_config('test.b', public.create_family('Keluarga B', 'Beni')::text, true);
reset role;

select tests.login('aaaaaaaa-0000-0000-0000-000000000005');
insert into public.wallets (family_id, name, type, opening_balance) values
  (current_setting('test.a')::uuid, 'BCA', 'bank', 10000000),
  (current_setting('test.a')::uuid, 'RDN', 'investment', 0);
select set_config('test.bank', (select id::text from public.wallets where name = 'BCA'), true),
       set_config('test.inv', (select id::text from public.wallets where name = 'RDN'), true),
       set_config('test.member', (select id::text from public.members), true);

select tests.throws(format(
  'select public.add_holding(%L, ''x'', ''saham'', ''Lot'', 1, 1, 1, current_date)', current_setting('test.bank')),
  'aset di dompet bukan investasi');

select set_config('test.h', public.add_holding(current_setting('test.inv')::uuid, 'Reksa', 'reksa_dana', 'Unit', 0, 0, 0, current_date)::text, true);
select tests.ok(tests.net() = 10000000, 'awal: kekayaan 10 jt');

select public.record_trade(current_setting('test.h')::uuid, 'buy', 5000000, 100, current_date,
  current_setting('test.bank')::uuid, current_setting('test.member')::uuid, now());
select tests.ok(tests.net() = 10000000 and tests.cash() = 0, 'transfer + beli 5 jt: kekayaan tetap, kas 0');
select tests.ok((select value from public.investment_wallets) = 5000000, 'nilai aset 5 jt');

select public.set_holding_value(current_setting('test.h')::uuid, 5200000, current_date);
select tests.ok(tests.net() = 10200000, 'perbarui nilai 5,2 jt: kekayaan +200 rb');

select tests.throws(format(
  'select public.record_trade(%L, ''sell'', 1, 101, current_date, null, null, now())', current_setting('test.h')),
  'menjual melebihi unit');

select public.record_trade(current_setting('test.h')::uuid, 'sell', 2700000, 50, current_date,
  null, null, now());
select tests.ok(
  (select quantity = 50 and cost_basis = 2500000 and current_value = 2600000 from public.investment_holdings),
  'jual separuh: unit, modal, dan nilai ikut separuh');
select tests.ok(tests.cash() = 2700000 and tests.net() = 10300000, 'hasil jual masuk kas, untung terealisasi');

select tests.throws(format('update public.wallets set is_archived = true where id = %L', current_setting('test.inv')),
  'arsip dompet yang masih berisi');
select tests.throws(format('update public.wallets set type = ''bank'' where id = %L', current_setting('test.inv')),
  'ganti tipe dompet berisi aset');
select tests.throws(format('delete from public.wallets where id = %L', current_setting('test.inv')),
  'hapus dompet berisi aset');

-- beli bertanggal mundur masuk ke riwayat bulan lalu
select public.record_trade(current_setting('test.h')::uuid, 'buy', 1000000, 0, (current_date - 62),
  null, null, now());
select tests.ok(
  (select value from public.portfolio_series(3) order by month limit 1) = 1000000
  and tests.net() = 10300000, 'beli bertanggal mundur: riwayat terisi, kekayaan tetap');
reset role;

-- keluarga B
select tests.login('bbbbbbbb-0000-0000-0000-000000000005');
select tests.ok(
  (select count(*) from public.investment_holdings) + (select count(*) from public.investment_trades)
  + (select count(*) from public.investment_valuations) + (select count(*) from public.investment_wallets) = 0,
  'keluarga B tidak melihat investasi A');
select tests.throws(format('select public.set_holding_value(%L, 1, current_date)', current_setting('test.h')),
  'keluarga B mengubah nilai aset A');
select tests.throws(format('select public.record_trade(%L, ''buy'', 1, 0, current_date, null, null, now())', current_setting('test.h')),
  'keluarga B membeli ke aset A');
select tests.throws(format(
  'select public.add_holding(%L, ''x'', ''saham'', ''Lot'', 1, 1, 1, current_date)', current_setting('test.inv')),
  'keluarga B memakai dompet A');
reset role;

select tests.login('aaaaaaaa-0000-0000-0000-000000000005');
delete from public.investment_holdings;
select tests.ok(tests.cash() = 5000000 and (select count(*) from public.investment_trades) = 0,
  'hapus aset: kas kembali seperti sebelum beli');
select public.add_holding(current_setting('test.inv')::uuid, 'Emas', 'emas', 'gram', 1, 1, 1, current_date);
reset role;

delete from public.transactions where family_id = current_setting('test.a')::uuid;
delete from public.families where id = current_setting('test.a')::uuid;
select tests.ok(not exists (select 1 from public.investment_holdings where family_id = current_setting('test.a')::uuid),
  'hapus keluarga meng-cascade investasi');
