-- 0004: tagihan rutin (PRD F11).
-- Semua anggota keluarga boleh mengelola tagihan (seperti anggaran).

create table public.bills (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 60),
  icon          text not null default 'receipt',
  category_id   uuid references public.categories(id) on delete set null,
  wallet_id     uuid references public.wallets(id) on delete set null,
  amount        bigint not null check (amount > 0 and amount <= 999999999999),
  due_day       smallint not null check (due_day between 1 and 31),
  recurrence    text not null default 'monthly' check (recurrence in ('monthly', 'yearly', 'once')),
  next_due_date date not null,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);
create index bills_family_due_idx on public.bills (family_id, next_due_date);

-- Kategori & dompet bawaan tagihan harus milik keluarga yang sama; kategorinya pengeluaran.
create or replace function public.check_bill_refs()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.category_id is not null and not exists (
    select 1 from categories where id = new.category_id and family_id = new.family_id and kind = 'expense'
  ) then
    raise exception 'Kategori tagihan tidak valid';
  end if;
  if new.wallet_id is not null
     and (select family_id from wallets where id = new.wallet_id) is distinct from new.family_id then
    raise exception 'Dompet tagihan tidak valid';
  end if;
  return new;
end $$;

create trigger bills_check_refs
before insert or update on public.bills
for each row execute function public.check_bill_refs();

alter table public.bills enable row level security;

create policy bills_select on public.bills for select to authenticated using (family_id = public.my_family_id());
create policy bills_insert on public.bills for insert to authenticated with check (family_id = public.my_family_id());
create policy bills_update on public.bills for update to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());
create policy bills_delete on public.bills for delete to authenticated using (family_id = public.my_family_id());

revoke all on public.bills from anon;
revoke insert, update on public.bills from authenticated;
grant insert (family_id, name, icon, category_id, wallet_id, amount, due_day, recurrence, next_due_date, is_active)
  on public.bills to authenticated;
grant update (name, icon, category_id, wallet_id, amount, due_day, recurrence, next_due_date, is_active)
  on public.bills to authenticated;

-- Bayar tagihan: catat pengeluaran dan majukan jatuh tempo dalam satu transaksi database.
-- p_due = jatuh tempo yang dilihat pengguna, supaya tagihan yang sama tidak terbayar dua kali.
-- p_next null = tagihan sekali bayar, langsung dinonaktifkan.
-- security invoker: RLS, hak kolom, dan trigger transaksi tetap berlaku.
create or replace function public.pay_bill(
  p_bill_id     uuid,
  p_due         date,
  p_next        date,
  p_amount      bigint,
  p_wallet_id   uuid,
  p_category_id uuid,
  p_member_id   uuid,
  p_occurred_at timestamptz
)
returns void language plpgsql security invoker set search_path = public as $$
declare
  v_name text;
begin
  if p_next is not null and p_next <= p_due then
    raise exception 'Jatuh tempo berikutnya tidak valid';
  end if;

  update bills
     set next_due_date = coalesce(p_next, next_due_date),
         is_active = p_next is not null
   where id = p_bill_id and next_due_date = p_due and is_active
   returning name into v_name;
  if v_name is null then
    raise exception 'Tagihan ini sudah dibayar atau berubah. Muat ulang halaman';
  end if;

  insert into transactions (family_id, type, amount, wallet_id, category_id, member_id, occurred_at, note)
  values (my_family_id(), 'expense', p_amount, p_wallet_id, p_category_id, p_member_id, p_occurred_at, v_name);
end $$;

revoke execute on function public.pay_bill(uuid, date, date, bigint, uuid, uuid, uuid, timestamptz) from public, anon;
grant  execute on function public.pay_bill(uuid, date, date, bigint, uuid, uuid, uuid, timestamptz) to authenticated;
