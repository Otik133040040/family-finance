-- 0005: investasi manual (PRD F9, §7).
-- Saldo dompet investasi = kas (wallet_balances − beli + jual) + nilai holding.
-- Semua anggota keluarga boleh mengelola investasi (seperti anggaran & tagihan).

create table public.investment_holdings (
  id               uuid primary key default gen_random_uuid(),
  family_id        uuid not null references public.families(id) on delete cascade,
  wallet_id        uuid not null references public.wallets(id),  -- no action: cascade hapus keluarga tetap jalan
  name             text not null check (char_length(name) between 1 and 60),
  asset_type       text not null check (asset_type in ('reksa_dana','saham','emas','deposito','obligasi','kripto','lainnya')),
  quantity         numeric(20,4) not null default 0 check (quantity >= 0),
  unit_label       text not null default 'Unit' check (unit_label in ('Unit','Lot','gram','Bulan')),
  cost_basis       bigint not null default 0 check (cost_basis between 0 and 999999999999),
  current_value    bigint not null default 0 check (current_value between 0 and 999999999999),
  value_updated_at timestamptz not null default now(),
  created_at       timestamptz not null default now()
);
create index investment_holdings_family_idx on public.investment_holdings (family_id);

create table public.investment_valuations (
  family_id  uuid not null references public.families(id) on delete cascade,
  holding_id uuid not null references public.investment_holdings(id) on delete cascade,
  date       date not null,
  value      bigint not null check (value between 0 and 999999999999),
  primary key (holding_id, date)
);

create table public.investment_trades (
  id             uuid primary key default gen_random_uuid(),
  family_id      uuid not null references public.families(id) on delete cascade,
  holding_id     uuid not null references public.investment_holdings(id) on delete cascade,
  kind           text not null check (kind in ('buy','sell')),
  amount         bigint not null check (amount > 0 and amount <= 999999999999),
  quantity       numeric(20,4) not null default 0 check (quantity >= 0),
  traded_on      date not null,
  transaction_id uuid references public.transactions(id) on delete set null,
  created_at     timestamptz not null default now()
);
create index investment_trades_family_idx on public.investment_trades (family_id, traded_on);

create or replace function public.check_holding_refs()
returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from wallets
                 where id = new.wallet_id and family_id = new.family_id and type = 'investment') then
    raise exception 'Pilih dompet bertipe Investasi';
  end if;
  return new;
end $$;
create trigger holdings_check_refs before insert or update of wallet_id, family_id
on public.investment_holdings for each row execute function public.check_holding_refs();

create or replace function public.check_holding_child_refs()
returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from investment_holdings where id = new.holding_id and family_id = new.family_id) then
    raise exception 'Aset investasi tidak ditemukan';
  end if;
  return new;
end $$;
create trigger valuations_check_refs before insert or update
on public.investment_valuations for each row execute function public.check_holding_child_refs();
create trigger trades_check_refs before insert or update of holding_id, family_id
on public.investment_trades for each row execute function public.check_holding_child_refs();

-- Dompet yang berisi aset tidak boleh berganti tipe.
create or replace function public.guard_investment_wallet_type()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.type is distinct from old.type
     and exists (select 1 from investment_holdings where wallet_id = old.id) then
    raise exception 'Dompet ini berisi aset investasi, tipenya tidak bisa diubah';
  end if;
  return new;
end $$;
create trigger wallets_guard_type before update of type on public.wallets
for each row execute function public.guard_investment_wallet_type();

-- Selisih kas akibat beli (−) dan jual (+), serta nilai aset, per dompet.
create or replace view public.investment_wallets
with (security_invoker = true) as
select
  h.family_id,
  h.wallet_id,
  coalesce(sum(t.cash), 0)::bigint as cash_change,
  (select coalesce(sum(current_value), 0) from public.investment_holdings x where x.wallet_id = h.wallet_id)::bigint as value
from public.investment_holdings h
left join (
  select holding_id, sum(case kind when 'buy' then -amount else amount end) as cash
  from public.investment_trades group by holding_id
) t on t.holding_id = h.id
group by h.family_id, h.wallet_id;

-- Arsip dompet: saldo (kas + aset) harus Rp0 (versi 0003 + investasi).
create or replace function public.guard_wallet_archive()
returns trigger language plpgsql set search_path = public as $$
declare
  v_balance bigint;
  v_change  bigint;
  v_value   bigint;
begin
  if tg_op = 'DELETE' and not exists (select 1 from families where id = old.family_id) then
    return old;
  end if;

  if tg_op = 'UPDATE' and new.is_archived and not old.is_archived then
    select balance into v_balance from wallet_balances where wallet_id = old.id;
    select cash_change, value into v_change, v_value from investment_wallets where wallet_id = old.id;
    if coalesce(v_balance, 0) + coalesce(v_change, 0) <> 0 or coalesce(v_value, 0) <> 0 then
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

-- RLS & hak akses
alter table public.investment_holdings   enable row level security;
alter table public.investment_valuations enable row level security;
alter table public.investment_trades     enable row level security;

create policy holdings_all on public.investment_holdings for all to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());
create policy valuations_all on public.investment_valuations for all to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());
create policy trades_all on public.investment_trades for all to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());

revoke all on public.investment_holdings, public.investment_valuations, public.investment_trades,
              public.investment_wallets from anon;
revoke insert, update on public.investment_holdings, public.investment_trades from authenticated;
grant insert (family_id, wallet_id, name, asset_type, quantity, unit_label, cost_basis, current_value)
  on public.investment_holdings to authenticated;
grant update (name, asset_type, quantity, unit_label, cost_basis, current_value, value_updated_at)
  on public.investment_holdings to authenticated;
grant insert (family_id, holding_id, kind, amount, quantity, traded_on, transaction_id)
  on public.investment_trades to authenticated;
revoke update on public.investment_valuations from authenticated;
grant update (value) on public.investment_valuations to authenticated;

-- Aset yang sudah dimiliki sebelum memakai aplikasi: tidak memotong kas.
create or replace function public.add_holding(
  p_wallet_id uuid, p_name text, p_asset_type text, p_unit_label text,
  p_quantity numeric, p_cost bigint, p_value bigint, p_date date
)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  v_id uuid;
begin
  insert into investment_holdings (family_id, wallet_id, name, asset_type, unit_label, quantity, cost_basis, current_value)
  values (my_family_id(), p_wallet_id, p_name, p_asset_type, p_unit_label, p_quantity, p_cost, p_value)
  returning id into v_id;
  insert into investment_valuations (family_id, holding_id, date, value) values (my_family_id(), v_id, p_date, p_value);
  return v_id;
end $$;

-- Nilai terkini = valuasi dengan tanggal terbaru.
create or replace function public.set_holding_value(p_holding_id uuid, p_value bigint, p_date date)
returns void language plpgsql security invoker set search_path = public as $$
begin
  perform 1 from investment_holdings where id = p_holding_id for update;
  if not found then raise exception 'Aset investasi tidak ditemukan'; end if;
  insert into investment_valuations (family_id, holding_id, date, value)
  values (my_family_id(), p_holding_id, p_date, p_value)
  on conflict (holding_id, date) do update set value = excluded.value;
  update investment_holdings
     set current_value = (select value from investment_valuations
                          where holding_id = p_holding_id order by date desc limit 1),
         value_updated_at = now()
   where id = p_holding_id;
end $$;

-- Beli/jual. p_other_wallet: bila diisi, sekalian mencatat transfer dari (beli) / ke (jual) dompet itu.
create or replace function public.record_trade(
  p_holding_id uuid, p_kind text, p_amount bigint, p_quantity numeric, p_date date,
  p_other_wallet uuid, p_member_id uuid, p_occurred_at timestamptz
)
returns void language plpgsql security invoker set search_path = public as $$
declare
  h          investment_holdings;
  v_fraction numeric;
  v_cost     bigint;
  v_value    bigint;
  v_qty      numeric;
  v_txn      uuid;
begin
  select * into h from investment_holdings where id = p_holding_id for update;
  if h.id is null then raise exception 'Aset investasi tidak ditemukan'; end if;

  if p_kind = 'buy' then
    v_cost := p_amount;
    v_value := p_amount;
    v_qty := p_quantity;
  elsif p_kind = 'sell' then
    if h.current_value = 0 and h.cost_basis = 0 then
      raise exception 'Aset ini sudah habis dijual';
    end if;
    if p_quantity > h.quantity then
      raise exception 'Jumlah yang dijual melebihi yang dimiliki';
    end if;
    -- Bagian yang dijual: dari jumlah unit, atau (tanpa unit) dari nominal terhadap nilai.
    v_fraction := case
      when p_quantity > 0 then p_quantity / h.quantity
      when h.current_value = 0 then 1
      else least(p_amount::numeric / h.current_value, 1)
    end;
    v_cost := -round(h.cost_basis * v_fraction);
    v_value := -round(h.current_value * v_fraction);
    v_qty := case when v_fraction = 1 then -h.quantity else -p_quantity end;
  else
    raise exception 'Jenis transaksi investasi tidak valid';
  end if;

  if p_other_wallet is not null then
    insert into transactions (family_id, type, amount, wallet_id, to_wallet_id, member_id, occurred_at, note)
    values (my_family_id(), 'transfer', p_amount,
            case p_kind when 'buy' then p_other_wallet else h.wallet_id end,
            case p_kind when 'buy' then h.wallet_id else p_other_wallet end,
            p_member_id, p_occurred_at,
            (case p_kind when 'buy' then 'Beli ' else 'Jual ' end) || h.name)
    returning id into v_txn;
  end if;

  insert into investment_trades (family_id, holding_id, kind, amount, quantity, traded_on, transaction_id)
  values (my_family_id(), h.id, p_kind, p_amount, p_quantity, p_date, v_txn);

  -- Riwayat nilai pada tanggal itu dan sesudahnya ikut bergeser.
  insert into investment_valuations (family_id, holding_id, date, value)
  values (my_family_id(), h.id, p_date, coalesce(
    (select value from investment_valuations where holding_id = h.id and date <= p_date order by date desc limit 1), 0))
  on conflict (holding_id, date) do nothing;
  update investment_valuations set value = greatest(value + v_value, 0)
   where holding_id = h.id and date >= p_date;

  update investment_holdings
     set quantity = greatest(quantity + v_qty, 0),
         cost_basis = greatest(cost_basis + v_cost, 0),
         current_value = (select value from investment_valuations where holding_id = h.id order by date desc limit 1)
   where id = h.id;
end $$;

-- Nilai portofolio di akhir tiap bulan (valuasi terakhir tiap aset).
create or replace function public.portfolio_series(p_months int default 6, p_end_month date default null)
returns table (month date, value bigint)
language sql stable security invoker set search_path = public as $$
  select m.month, coalesce((
    select sum(v.value) from (
      select distinct on (holding_id) holding_id, value
      from investment_valuations
      where family_id = public.my_family_id() and date < (m.month + interval '1 month')::date
      order by holding_id, date desc
    ) v
  ), 0)::bigint
  from public.month_range(p_months, p_end_month) m
  order by m.month
$$;

-- Kekayaan bersih = saldo awal + pemasukan − pengeluaran − beli + jual + nilai aset.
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
          ), 0) + p.value)::bigint
  from public.month_range(p_months, p_end_month) m
  join public.portfolio_series(p_months, p_end_month) p on p.month = m.month
  order by m.month
$$;

revoke execute on function public.add_holding(uuid, text, text, text, numeric, bigint, bigint, date) from public, anon;
revoke execute on function public.set_holding_value(uuid, bigint, date) from public, anon;
revoke execute on function public.record_trade(uuid, text, bigint, numeric, date, uuid, uuid, timestamptz) from public, anon;
revoke execute on function public.portfolio_series(int, date) from public, anon;
grant execute on function public.add_holding(uuid, text, text, text, numeric, bigint, bigint, date) to authenticated;
grant execute on function public.set_holding_value(uuid, bigint, date) to authenticated;
grant execute on function public.record_trade(uuid, text, bigint, numeric, date, uuid, uuid, timestamptz) to authenticated;
grant execute on function public.portfolio_series(int, date) to authenticated;
