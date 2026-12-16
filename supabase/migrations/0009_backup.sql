-- 0009: pulihkan data keluarga dari backup JSON (PRD F15).
-- Hanya pemilik, dan hanya ke keluarga yang belum punya data, supaya tidak ada yang tertimpa.
-- Semua id dibuat baru dan setiap rujukan dipetakan dari isi backup, jadi backup yang diubah-ubah
-- tidak bisa menunjuk data keluarga lain.

-- Penjaga arsip (0007) dilewati saat memulihkan: status arsip disalin apa adanya dari backup.
create or replace function public.guard_wallet_archive()
returns trigger language plpgsql set search_path = public as $$
declare
  v_balance bigint;
  v_change  bigint;
  v_value   bigint;
  v_debt    bigint;
begin
  if tg_op = 'DELETE' and not exists (select 1 from families where id = old.family_id) then
    return old;
  end if;
  -- hanya diset oleh restore_backup (tidak bisa diset lewat API)
  if coalesce(current_setting('app.restoring', true), '') = 'on' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;

  if tg_op = 'UPDATE' and new.is_archived and not old.is_archived then
    select balance into v_balance from wallet_balances where wallet_id = old.id;
    select cash_change, value into v_change, v_value from investment_wallets where wallet_id = old.id;
    select cash_change into v_debt from debt_wallets where wallet_id = old.id;
    if coalesce(v_balance, 0) + coalesce(v_change, 0) + coalesce(v_debt, 0) <> 0 or coalesce(v_value, 0) <> 0 then
      raise exception 'Saldo dompet harus Rp0 sebelum diarsipkan. Pindahkan dulu sisanya lewat transfer';
    end if;
  end if;

  if (tg_op = 'DELETE' and not old.is_archived)
     or (tg_op = 'UPDATE' and new.is_archived and not old.is_archived) then
    if not exists (select 1 from wallets
                   where family_id = old.family_id and id <> old.id and not is_archived) then
      raise exception 'Minimal harus ada satu dompet aktif';
    end if;
  end if;

  return case when tg_op = 'DELETE' then old else new end;
end $$;

create or replace function public.restore_backup(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  f      uuid := public.my_family_id();
  t      jsonb := p -> 'tables';
  r      record;
  v_id   uuid;
  v_used uuid[] := '{}';
  v_old_wallets    uuid[];
  v_old_categories uuid[];
begin
  if f is null or not public.is_family_owner() then
    raise exception 'Hanya pemilik keluarga yang bisa memulihkan backup';
  end if;
  if (p ->> 'version') is distinct from '1' or jsonb_typeof(t) is distinct from 'object' then
    raise exception 'File backup tidak dikenali';
  end if;
  perform 1 from families where id = f for update;  -- cegah dua pemulihan bersamaan
  if exists (select 1 from transactions where family_id = f)
     or exists (select 1 from budgets where family_id = f)
     or exists (select 1 from bills where family_id = f)
     or exists (select 1 from investment_holdings where family_id = f)
     or exists (select 1 from savings_goals where family_id = f)
     or exists (select 1 from debts where family_id = f)
     or exists (select 1 from zakat_records where family_id = f) then
    raise exception 'Pemulihan hanya untuk keluarga yang belum punya data. Buat keluarga baru dulu';
  end if;

  drop table if exists restore_map;
  create temp table restore_map (old uuid primary key, new uuid not null) on commit drop;
  perform set_config('app.restoring', 'on', true);

  update families set name = p #>> '{family,name}', allocation = p #> '{family,allocation}' where id = f;

  -- Anggota: pemilik → pemilik sekarang; lainnya dicocokkan lewat nama, sisanya jadi anggota tanpa login.
  for r in select * from jsonb_populate_recordset(null::public.members, t -> 'members')
           order by (role = 'owner') desc, created_at loop
    v_id := null;
    select id into v_id from members
     where family_id = f and not (id = any (v_used))
       and case when r.role = 'owner' then role = 'owner' else role <> 'owner' and lower(display_name) = lower(r.display_name) end
     limit 1;
    if v_id is null then
      insert into members (family_id, display_name, role, avatar_color)
      values (f, r.display_name, 'member', coalesce(r.avatar_color, 'teal'))
      returning id into v_id;
    end if;
    v_used := v_used || v_id;
    insert into restore_map values (r.id, v_id);
  end loop;

  -- Dompet & kategori bawaan diganti dengan milik backup.
  select coalesce(array_agg(id), '{}') into v_old_wallets from wallets where family_id = f;
  select coalesce(array_agg(id), '{}') into v_old_categories from categories where family_id = f;

  insert into restore_map select id, gen_random_uuid() from jsonb_populate_recordset(null::public.wallets, t -> 'wallets');
  insert into wallets (id, family_id, name, type, opening_balance, icon, sort_order, created_at)
  select m.new, f, w.name, w.type, w.opening_balance, w.icon, coalesce(w.sort_order, 0), coalesce(w.created_at, now())
  from jsonb_populate_recordset(null::public.wallets, t -> 'wallets') w join restore_map m on m.old = w.id;

  insert into restore_map select id, gen_random_uuid() from jsonb_populate_recordset(null::public.categories, t -> 'categories');
  insert into categories (id, family_id, name, kind, icon, color, bucket, sort_order, created_at)
  select m.new, f, c.name, c.kind, c.icon, c.color, c.bucket, coalesce(c.sort_order, 0), coalesce(c.created_at, now())
  from jsonb_populate_recordset(null::public.categories, t -> 'categories') c join restore_map m on m.old = c.id;

  delete from categories where id = any (v_old_categories);
  delete from wallets where id = any (v_old_wallets);

  -- Foto struk tidak ikut di backup, jadi receipt_path dikosongkan.
  insert into restore_map select id, gen_random_uuid() from jsonb_populate_recordset(null::public.transactions, t -> 'transactions');
  insert into transactions (id, family_id, type, amount, wallet_id, to_wallet_id, category_id, member_id, occurred_at, note, created_at)
  select m.new, f, x.type, x.amount,
         (select new from restore_map where old = x.wallet_id),
         (select new from restore_map where old = x.to_wallet_id),
         (select new from restore_map where old = x.category_id),
         (select new from restore_map where old = x.member_id),
         x.occurred_at, x.note, coalesce(x.created_at, now())
  from jsonb_populate_recordset(null::public.transactions, t -> 'transactions') x join restore_map m on m.old = x.id;

  insert into budgets (family_id, category_id, month, amount)
  select f, (select new from restore_map where old = x.category_id), x.month, x.amount
  from jsonb_populate_recordset(null::public.budgets, t -> 'budgets') x;

  insert into bills (family_id, name, icon, category_id, wallet_id, amount, due_day, recurrence, next_due_date, is_active, created_at)
  select f, x.name, x.icon,
         (select new from restore_map where old = x.category_id),
         (select new from restore_map where old = x.wallet_id),
         x.amount, x.due_day, x.recurrence, x.next_due_date, x.is_active, coalesce(x.created_at, now())
  from jsonb_populate_recordset(null::public.bills, t -> 'bills') x;

  insert into restore_map select id, gen_random_uuid() from jsonb_populate_recordset(null::public.investment_holdings, t -> 'investment_holdings');
  insert into investment_holdings (id, family_id, wallet_id, name, asset_type, quantity, unit_label, cost_basis, current_value, value_updated_at, created_at)
  select m.new, f, (select new from restore_map where old = x.wallet_id), x.name, x.asset_type, x.quantity, x.unit_label,
         x.cost_basis, x.current_value, coalesce(x.value_updated_at, now()), coalesce(x.created_at, now())
  from jsonb_populate_recordset(null::public.investment_holdings, t -> 'investment_holdings') x join restore_map m on m.old = x.id;

  insert into investment_valuations (family_id, holding_id, date, value)
  select f, (select new from restore_map where old = x.holding_id), x.date, x.value
  from jsonb_populate_recordset(null::public.investment_valuations, t -> 'investment_valuations') x;

  insert into investment_trades (family_id, holding_id, kind, amount, quantity, traded_on, transaction_id, created_at)
  select f, (select new from restore_map where old = x.holding_id), x.kind, x.amount, x.quantity, x.traded_on,
         (select new from restore_map where old = x.transaction_id), coalesce(x.created_at, now())
  from jsonb_populate_recordset(null::public.investment_trades, t -> 'investment_trades') x;

  insert into restore_map select id, gen_random_uuid() from jsonb_populate_recordset(null::public.savings_goals, t -> 'savings_goals');
  insert into savings_goals (id, family_id, name, icon, target_amount, target_date, wallet_id, completed_at, created_at)
  select m.new, f, x.name, x.icon, x.target_amount, x.target_date,
         (select new from restore_map where old = x.wallet_id), x.completed_at, coalesce(x.created_at, now())
  from jsonb_populate_recordset(null::public.savings_goals, t -> 'savings_goals') x join restore_map m on m.old = x.id;

  insert into goal_contributions (family_id, goal_id, amount, contributed_on, member_id, transaction_id, created_at)
  select f, (select new from restore_map where old = x.goal_id), x.amount, x.contributed_on,
         (select new from restore_map where old = x.member_id),
         (select new from restore_map where old = x.transaction_id), coalesce(x.created_at, now())
  from jsonb_populate_recordset(null::public.goal_contributions, t -> 'goal_contributions') x;

  insert into restore_map select id, gen_random_uuid() from jsonb_populate_recordset(null::public.debts, t -> 'debts');
  insert into debts (id, family_id, direction, party, principal, debt_date, due_date, note, wallet_id, created_at)
  select m.new, f, x.direction, x.party, x.principal, x.debt_date, x.due_date, x.note,
         (select new from restore_map where old = x.wallet_id), coalesce(x.created_at, now())
  from jsonb_populate_recordset(null::public.debts, t -> 'debts') x join restore_map m on m.old = x.id;

  insert into debt_payments (family_id, debt_id, amount, paid_on, wallet_id, transaction_id, created_at)
  select f, (select new from restore_map where old = x.debt_id), x.amount, x.paid_on,
         (select new from restore_map where old = x.wallet_id),
         (select new from restore_map where old = x.transaction_id), coalesce(x.created_at, now())
  from jsonb_populate_recordset(null::public.debt_payments, t -> 'debt_payments') x;

  insert into zakat_settings (family_id, gold_price, fitrah_per_person)
  select f, x.gold_price, x.fitrah_per_person
  from jsonb_populate_recordset(null::public.zakat_settings, t -> 'zakat_settings') x limit 1
  on conflict (family_id) do update set gold_price = excluded.gold_price, fitrah_per_person = excluded.fitrah_per_person;

  insert into zakat_records (family_id, kind, amount, paid_on, recipient, transaction_id, created_at)
  select f, x.kind, x.amount, x.paid_on, x.recipient,
         (select new from restore_map where old = x.transaction_id), coalesce(x.created_at, now())
  from jsonb_populate_recordset(null::public.zakat_records, t -> 'zakat_records') x;

  -- Status arsip disalin terakhir: transaksi tidak boleh dibuat pada dompet/kategori terarsip.
  update wallets w set is_archived = true
    from jsonb_populate_recordset(null::public.wallets, t -> 'wallets') x join restore_map m on m.old = x.id
   where w.id = m.new and x.is_archived;
  update categories c set is_archived = true
    from jsonb_populate_recordset(null::public.categories, t -> 'categories') x join restore_map m on m.old = x.id
   where c.id = m.new and x.is_archived;

  if not exists (select 1 from wallets where family_id = f and not is_archived) then
    raise exception 'Backup tidak punya dompet aktif';
  end if;
  perform set_config('app.restoring', 'off', true);
end $$;

revoke execute on function public.restore_backup(jsonb) from public, anon;
grant  execute on function public.restore_backup(jsonb) to authenticated;
