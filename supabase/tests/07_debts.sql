-- Utang & piutang: saldo dompet, kekayaan bersih, isolasi (0007).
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
  ('aaaaaaaa-0000-0000-0000-000000000007', 'a7@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000007', 'b7@test.local');
select tests.login('aaaaaaaa-0000-0000-0000-000000000007');
select set_config('test.a', public.create_family('Keluarga A', 'Ayu')::text, true);
reset role;
select tests.login('bbbbbbbb-0000-0000-0000-000000000007');
select set_config('test.b', public.create_family('Keluarga B', 'Beni')::text, true);
reset role;

-- fungsi bantu dibuat sebelum login (schema tests milik postgres)
create function tests.net() returns bigint language sql as
  $f$ select net_worth from public.net_worth_series(1) $f$;
create function tests.cash() returns bigint language sql as
  $f$ select b.balance + coalesce(d.cash_change, 0) from public.wallet_balances b
      left join public.debt_wallets d using (wallet_id) where b.wallet_id = current_setting('test.wallet')::uuid $f$;
grant execute on function tests.net(), tests.cash() to authenticated;

select tests.login('aaaaaaaa-0000-0000-0000-000000000007');
insert into public.wallets (family_id, name, type, opening_balance) values (current_setting('test.a')::uuid, 'BCA', 'bank', 10000000);
select set_config('test.wallet', (select id::text from public.wallets where name = 'BCA'), true),
       set_config('test.cat', (select id::text from public.categories where name = 'Lainnya' and kind = 'expense'), true),
       set_config('test.member', (select id::text from public.members), true);

insert into public.debts (family_id, direction, party, principal, debt_date, wallet_id)
values (current_setting('test.a')::uuid, 'utang', 'Bank', 6000000, current_date, current_setting('test.wallet')::uuid);
select set_config('test.debt', (select id::text from public.debts where party = 'Bank'), true);
select tests.ok(tests.cash() = 16000000 and tests.net() = 10000000, 'pinjam lewat dompet: saldo naik, kekayaan tetap');

insert into public.debts (family_id, direction, party, principal, debt_date)
values (current_setting('test.a')::uuid, 'utang', 'Motor', 2000000, current_date);
select tests.ok(tests.net() = 8000000 and tests.cash() = 16000000, 'utang tanpa uang masuk: kekayaan turun');

insert into public.debts (family_id, direction, party, principal, debt_date, wallet_id)
values (current_setting('test.a')::uuid, 'piutang', 'Andi', 1000000, current_date, current_setting('test.wallet')::uuid);
select set_config('test.lend', (select id::text from public.debts where party = 'Andi'), true);
select tests.ok(tests.cash() = 15000000 and tests.net() = 8000000, 'meminjamkan: saldo turun, kekayaan tetap');

select public.pay_debt(current_setting('test.debt')::uuid, 1000000, current_date, current_setting('test.wallet')::uuid, null, null, now());
select tests.ok(tests.cash() = 14000000 and tests.net() = 8000000, 'cicilan tanpa kategori: kekayaan tetap');
select public.pay_debt(current_setting('test.lend')::uuid, 400000, current_date, current_setting('test.wallet')::uuid, null, null, now());
select tests.ok(tests.cash() = 14400000 and tests.net() = 8000000, 'piutang dibayar: saldo naik, kekayaan tetap');

select public.pay_debt(current_setting('test.debt')::uuid, 500000, current_date, current_setting('test.wallet')::uuid,
  current_setting('test.cat')::uuid, current_setting('test.member')::uuid, now());
select tests.ok(
  tests.cash() = 13900000 and tests.net() = 8000000
  and (select count(*) from public.transactions where type = 'expense' and note = 'Cicilan Bank') = 1,
  'cicilan sebagai pengeluaran: saldo turun sekali, kekayaan tetap');

update public.transactions set amount = 700000 where note = 'Cicilan Bank';
select tests.ok(
  (select sum(amount) from public.debt_payments where debt_id = current_setting('test.debt')::uuid) = 1700000
  and tests.net() = 8000000, 'ubah nominal transaksi: cicilan ikut');
delete from public.transactions where note = 'Cicilan Bank';
select tests.ok(
  (select sum(amount) from public.debt_payments where debt_id = current_setting('test.debt')::uuid) = 1000000
  and tests.net() = 8000000, 'hapus transaksi: cicilan batal');

select tests.throws(format('select public.pay_debt(%L, 5000001, current_date, null, null, null, now())',
  current_setting('test.debt')), 'bayar melebihi sisa');
select tests.throws(format('select public.pay_debt(%L, 1, current_date, %L, %L, null, now())',
  current_setting('test.lend'), current_setting('test.wallet'), current_setting('test.cat')),
  'piutang dicatat sebagai pengeluaran');
select tests.throws(format('update public.debts set principal = 1 where id = %L', current_setting('test.debt')),
  'mengubah pokok');
select tests.throws(format('update public.wallets set is_archived = true where id = %L', current_setting('test.wallet')),
  'arsip dompet bersaldo dari pinjaman');
reset role;

select tests.login('bbbbbbbb-0000-0000-0000-000000000007');
select tests.ok((select count(*) from public.debts) + (select count(*) from public.debt_payments)
  + (select count(*) from public.debt_wallets) = 0, 'keluarga B tidak melihat utang A');
select tests.throws(format('select public.pay_debt(%L, 1, current_date, null, null, null, now())',
  current_setting('test.debt')), 'keluarga B membayar utang A');
select tests.throws(format(
  'insert into public.debts (family_id, direction, party, principal, debt_date, wallet_id) values (%L, ''utang'', ''x'', 1, current_date, %L)',
  current_setting('test.b'), current_setting('test.wallet')), 'dompet keluarga lain di utang');
select tests.throws(format(
  'insert into public.debt_payments (family_id, debt_id, amount, paid_on) values (%L, %L, 1, current_date)',
  current_setting('test.b'), current_setting('test.debt')), 'cicilan B menunjuk utang A');
reset role;

delete from public.transactions where family_id = current_setting('test.a')::uuid;
delete from public.families where id = current_setting('test.a')::uuid;
select tests.ok(not exists (select 1 from public.debts where family_id = current_setting('test.a')::uuid),
  'hapus keluarga meng-cascade utang');
