-- 0007: utang & piutang (PRD F13).
-- Uang pinjaman yang lewat dompet menyesuaikan saldo dompet, bukan pemasukan/pengeluaran.
-- Cicilan utang boleh dicatat sebagai pengeluaran (masuk anggaran); lalu saldo diubah oleh transaksinya.
-- Kekayaan bersih: − sisa utang + sisa piutang. Semua anggota keluarga boleh mengelola.

create table public.debts (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references public.families(id) on delete cascade,
  direction  text not null check (direction in ('utang', 'piutang')),
  party      text not null check (char_length(party) between 1 and 60),
  principal  bigint not null check (principal > 0 and principal <= 999999999999),
  debt_date  date not null,
  due_date   date,
  note       text check (char_length(note) <= 200),
  wallet_id  uuid references public.wallets(id),  -- diisi = uangnya masuk (utang) / keluar (piutang)
  created_at timestamptz not null default now()
);
create index debts_family_idx on public.debts (family_id);

create table public.debt_payments (
  id             uuid primary key default gen_random_uuid(),
  family_id      uuid not null references public.families(id) on delete cascade,
  debt_id        uuid not null references public.debts(id) on delete cascade,
  amount         bigint not null check (amount > 0 and amount <= 999999999999),
  paid_on        date not null,
  wallet_id      uuid references public.wallets(id),
  -- Transaksi pengeluaran dihapus = cicilannya ikut batal.
  transaction_id uuid references public.transactions(id) on delete cascade,
  created_at     timestamptz not null default now(),
  constraint payment_one_source check (wallet_id is null or transaction_id is null)
);
create index debt_payments_debt_idx on public.debt_payments (debt_id, paid_on);
create index debt_payments_txn_idx on public.debt_payments (transaction_id);

create or replace function public.check_debt_refs()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.wallet_id is not null
     and (select family_id from wallets where id = new.wallet_id) is distinct from new.family_id then
    raise exception 'Dompet tidak valid';
  end if;
  if tg_table_name = 'debt_payments' then
    if not exists (select 1 from debts where id = new.debt_id and family_id = new.family_id) then
      raise exception 'Catatan utang tidak ditemukan';
    end if;
    if new.transaction_id is not null
       and (select family_id from transactions where id = new.transaction_id) is distinct from new.family_id then
      raise exception 'Transaksi tidak valid';
    end if;
  end if;
  return new;
end $$;
create trigger debts_check_refs before insert or update of wallet_id, family_id on public.debts
for each row execute function public.check_debt_refs();
create trigger debt_payments_check_refs before insert on public.debt_payments
for each row execute function public.check_debt_refs();

-- Nominal transaksi cicilan diubah → cicilan ikut. Berubah jadi bukan pengeluaran → cicilan batal.
create or replace function public.sync_debt_payment()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.type <> 'expense' then
    delete from debt_payments where transaction_id = new.id;
  else
    update debt_payments set amount = new.amount, paid_on = (new.occurred_at at time zone 'Asia/Jakarta')::date
     where transaction_id = new.id;
  end if;
  return new;
end $$;
create trigger transactions_sync_debt after update of amount, type, occurred_at on public.transactions
for each row execute function public.sync_debt_payment();

-- Selisih saldo dompet akibat pinjaman & pembayaran yang tidak lewat tabel transaksi.
create or replace view public.debt_wallets
with (security_invoker = true) as
select family_id, wallet_id, sum(cash)::bigint as cash_change
from (
  select family_id, wallet_id, case direction when 'utang' then principal else -principal end as cash
  from public.debts where wallet_id is not null
  union all
  select p.family_id, p.wallet_id, case d.direction when 'utang' then -p.amount else p.amount end
  from public.debt_payments p join public.debts d on d.id = p.debt_id
  where p.wallet_id is not null
) x
group by family_id, wallet_id;

-- Arsip dompet: saldo (termasuk investasi & pinjaman) harus Rp0.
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

alter table public.debts         enable row level security;
alter table public.debt_payments enable row level security;

create policy debts_all on public.debts for all to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());
create policy debt_payments_all on public.debt_payments for all to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());

revoke all on public.debts, public.debt_payments, public.debt_wallets from anon;
revoke insert, update on public.debts from authenticated;
grant insert (family_id, direction, party, principal, debt_date, due_date, note, wallet_id) on public.debts to authenticated;
grant update (party, due_date, note) on public.debts to authenticated;
revoke update on public.debt_payments from authenticated;

-- Cicilan/pelunasan. p_category_id diisi (hanya utang) = dicatat sebagai pengeluaran.
create or replace function public.pay_debt(
  p_debt_id uuid, p_amount bigint, p_date date, p_wallet_id uuid,
  p_category_id uuid, p_member_id uuid, p_occurred_at timestamptz
)
returns void language plpgsql security invoker set search_path = public as $$
declare
  d       debts;
  v_paid  bigint;
  v_txn   uuid;
begin
  select * into d from debts where id = p_debt_id for update;
  if d.id is null then raise exception 'Catatan utang tidak ditemukan'; end if;

  select coalesce(sum(amount), 0) into v_paid from debt_payments where debt_id = d.id;
  if p_amount > d.principal - v_paid then
    raise exception 'Nominal melebihi sisa';
  end if;

  if p_category_id is not null then
    if d.direction <> 'utang' then raise exception 'Hanya cicilan utang yang bisa dicatat sebagai pengeluaran'; end if;
    if p_wallet_id is null then raise exception 'Pilih dompet untuk pengeluaran ini'; end if;
    insert into transactions (family_id, type, amount, wallet_id, category_id, member_id, occurred_at, note)
    values (my_family_id(), 'expense', p_amount, p_wallet_id, p_category_id, p_member_id, p_occurred_at,
            'Cicilan ' || d.party)
    returning id into v_txn;
  end if;

  insert into debt_payments (family_id, debt_id, amount, paid_on, wallet_id, transaction_id)
  values (my_family_id(), d.id, p_amount, p_date,
          case when v_txn is null then p_wallet_id end, v_txn);
end $$;
revoke execute on function public.pay_debt(uuid, bigint, date, uuid, uuid, uuid, timestamptz) from public, anon;
grant  execute on function public.pay_debt(uuid, bigint, date, uuid, uuid, uuid, timestamptz) to authenticated;

-- Kekayaan bersih (0005) + pinjaman: kas lewat dompet, dikurangi sisa utang, ditambah sisa piutang.
create or replace function public.net_worth_series(p_months int default 6, p_end_month date default null)
returns table (month date, net_worth bigint)
language sql stable security invoker set search_path = public as $$
  with opening as (
    select coalesce(sum(opening_balance), 0) as total from wallets where family_id = public.my_family_id()
  )
  select m.month,
         ((select total from opening) + coalesce((
            select sum(case t.type when 'income' then t.amount when 'expense' then -t.amount else 0 end)
            from transactions t
            where t.family_id = public.my_family_id()
              and t.occurred_at < ((m.month + interval '1 month')::timestamp at time zone 'Asia/Jakarta')
          ), 0) + coalesce((
            select sum(case i.kind when 'buy' then -i.amount else i.amount end)
            from investment_trades i
            where i.family_id = public.my_family_id() and i.traded_on < (m.month + interval '1 month')::date
          ), 0) + p.value
          + coalesce((
            -- kas dari pinjaman (±pokok) dan sisa pinjaman (∓pokok) pada akhir bulan itu
            select sum(
              (case d.direction when 'utang' then 1 else -1 end)
              * ((case when d.wallet_id is not null then d.principal else 0 end) - d.principal))
            from debts d
            where d.family_id = public.my_family_id() and d.debt_date < (m.month + interval '1 month')::date
          ), 0)
          + coalesce((
            select sum(
              (case d.direction when 'utang' then 1 else -1 end)
              * (x.amount - (case when x.wallet_id is not null then x.amount else 0 end)))
            from debt_payments x join debts d on d.id = x.debt_id
            where x.family_id = public.my_family_id() and x.paid_on < (m.month + interval '1 month')::date
          ), 0))::bigint
  from public.month_range(p_months, p_end_month) m
  join public.portfolio_series(p_months, p_end_month) p on p.month = m.month
  order by m.month
$$;
