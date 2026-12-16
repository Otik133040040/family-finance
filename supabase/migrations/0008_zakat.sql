-- 0008: zakat & sedekah (PRD F14). Semua anggota keluarga boleh mengelola.

create table public.zakat_settings (
  family_id         uuid primary key references public.families(id) on delete cascade,
  gold_price        bigint check (gold_price > 0 and gold_price <= 999999999999),        -- per gram
  fitrah_per_person bigint check (fitrah_per_person > 0 and fitrah_per_person <= 999999999999),
  updated_at        timestamptz not null default now()
);

create table public.zakat_records (
  id             uuid primary key default gen_random_uuid(),
  family_id      uuid not null references public.families(id) on delete cascade,
  kind           text not null check (kind in ('maal', 'fitrah', 'sedekah', 'infak')),
  amount         bigint not null check (amount > 0 and amount <= 999999999999),
  paid_on        date not null,
  recipient      text check (char_length(recipient) <= 80),
  -- Transaksi pengeluaran dihapus = catatannya ikut terhapus.
  transaction_id uuid references public.transactions(id) on delete cascade,
  created_at     timestamptz not null default now()
);
create index zakat_records_family_idx on public.zakat_records (family_id, paid_on);
create index zakat_records_txn_idx on public.zakat_records (transaction_id);

create or replace function public.check_zakat_refs()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.transaction_id is not null
     and (select family_id from transactions where id = new.transaction_id) is distinct from new.family_id then
    raise exception 'Transaksi tidak valid';
  end if;
  return new;
end $$;
create trigger zakat_check_refs before insert on public.zakat_records
for each row execute function public.check_zakat_refs();

-- Nominal/tanggal transaksi diubah → catatan ikut. Berubah jadi bukan pengeluaran → catatan dihapus.
create or replace function public.sync_zakat_record()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.type <> 'expense' then
    delete from zakat_records where transaction_id = new.id;
  else
    update zakat_records set amount = new.amount, paid_on = (new.occurred_at at time zone 'Asia/Jakarta')::date
     where transaction_id = new.id;
  end if;
  return new;
end $$;
create trigger transactions_sync_zakat after update of amount, type, occurred_at on public.transactions
for each row execute function public.sync_zakat_record();

alter table public.zakat_settings enable row level security;
alter table public.zakat_records  enable row level security;

create policy zakat_settings_all on public.zakat_settings for all to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());
create policy zakat_records_all on public.zakat_records for all to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());

revoke all on public.zakat_settings, public.zakat_records from anon;
revoke update on public.zakat_records from authenticated;

-- Catat pembayaran. p_wallet_id diisi = sekalian dicatat sebagai pengeluaran.
create or replace function public.record_zakat(
  p_kind text, p_amount bigint, p_date date, p_recipient text,
  p_wallet_id uuid, p_category_id uuid, p_member_id uuid, p_occurred_at timestamptz
)
returns void language plpgsql security invoker set search_path = public as $$
declare
  v_txn uuid;
begin
  if p_wallet_id is not null then
    if p_category_id is null then raise exception 'Pilih kategori pengeluaran'; end if;
    insert into transactions (family_id, type, amount, wallet_id, category_id, member_id, occurred_at, note)
    values (my_family_id(), 'expense', p_amount, p_wallet_id, p_category_id, p_member_id, p_occurred_at,
            case p_kind when 'maal' then 'Zakat maal' when 'fitrah' then 'Zakat fitrah'
                        when 'infak' then 'Infak' else 'Sedekah' end
            || coalesce(' · ' || p_recipient, ''))
    returning id into v_txn;
  end if;

  insert into zakat_records (family_id, kind, amount, paid_on, recipient, transaction_id)
  values (my_family_id(), p_kind, p_amount, p_date, p_recipient, v_txn);
end $$;
revoke execute on function public.record_zakat(text, bigint, date, text, uuid, uuid, uuid, timestamptz) from public, anon;
grant  execute on function public.record_zakat(text, bigint, date, text, uuid, uuid, uuid, timestamptz) to authenticated;
