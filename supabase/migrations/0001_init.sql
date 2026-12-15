-- Dompet Keluarga — Tahap 1 (MVP) schema
-- Jalankan lewat Supabase CLI: `supabase db push` (atau tempel di SQL Editor Supabase).
-- Uang disimpan sebagai bigint dalam Rupiah utuh.

create extension if not exists pgcrypto with schema extensions;

-- =========================================================
-- Enums
-- =========================================================
create type public.member_role   as enum ('owner', 'member');
create type public.wallet_type   as enum ('cash', 'bank', 'ewallet', 'investment', 'savings');
create type public.txn_type      as enum ('expense', 'income', 'transfer');
create type public.category_kind as enum ('expense', 'income');
create type public.budget_bucket as enum ('kebutuhan', 'keinginan', 'tabungan', 'investasi');

-- =========================================================
-- Tables
-- =========================================================
create table public.families (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 80),
  invite_code text not null unique
              default upper(substr(encode(extensions.gen_random_bytes(6), 'hex'), 1, 8)),
  allocation  jsonb not null
              default '{"kebutuhan":50,"tabungan":20,"investasi":20,"keinginan":10}'::jsonb,
  created_at  timestamptz not null default now()
);

create table public.members (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  user_id       uuid unique references auth.users(id) on delete set null, -- null = anggota tanpa login (anak)
  display_name  text not null check (char_length(display_name) between 1 and 40),
  role          public.member_role not null default 'member',
  avatar_color  text not null default 'teal',
  created_at    timestamptz not null default now()
);
create index members_family_idx on public.members(family_id);

create table public.wallets (
  id              uuid primary key default gen_random_uuid(),
  family_id       uuid not null references public.families(id) on delete cascade,
  name            text not null check (char_length(name) between 1 and 40),
  type            public.wallet_type not null,
  opening_balance bigint not null default 0,
  icon            text,
  is_archived     boolean not null default false,
  sort_order      int not null default 0,
  created_at      timestamptz not null default now()
);
create index wallets_family_idx on public.wallets(family_id);

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 40),
  kind        public.category_kind not null,
  icon        text not null default 'more_horiz',   -- nama Material Symbol
  color       text,                                 -- food|transport|bills|edu|health|shopping
  bucket      public.budget_bucket,                 -- untuk amplop alokasi gaji (khusus expense)
  is_archived boolean not null default false,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);
create index categories_family_idx on public.categories(family_id);

create table public.transactions (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null references public.families(id) on delete cascade,
  type         public.txn_type not null,
  amount       bigint not null check (amount > 0),
  wallet_id    uuid not null references public.wallets(id) on delete restrict,
  to_wallet_id uuid references public.wallets(id) on delete restrict,
  category_id  uuid references public.categories(id) on delete restrict,
  member_id    uuid references public.members(id) on delete set null,
  occurred_at  timestamptz not null default now(),
  note         text check (char_length(note) <= 200),
  receipt_path text,
  created_by   uuid references auth.users(id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint transfer_shape check (
    (type = 'transfer' and to_wallet_id is not null and to_wallet_id <> wallet_id and category_id is null)
    or
    (type <> 'transfer' and to_wallet_id is null and category_id is not null)
  )
);
create index transactions_family_date_idx on public.transactions(family_id, occurred_at desc);
create index transactions_wallet_idx      on public.transactions(wallet_id);
create index transactions_to_wallet_idx   on public.transactions(to_wallet_id);
create index transactions_category_idx    on public.transactions(category_id);

create table public.budgets (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  month       date not null check (extract(day from month) = 1),
  amount      bigint not null check (amount >= 0),
  created_at  timestamptz not null default now(),
  unique (category_id, month)
);
create index budgets_family_month_idx on public.budgets(family_id, month);

-- =========================================================
-- Helper functions (security definer: dipakai oleh RLS)
-- =========================================================
create or replace function public.my_family_id()
returns uuid language sql stable security definer set search_path = public as $$
  select family_id from public.members where user_id = auth.uid()
$$;

create or replace function public.is_family_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and role = 'owner')
$$;

-- Pastikan dompet/kategori/anggota pada transaksi milik keluarga yang sama
create or replace function public.check_transaction_refs()
returns trigger language plpgsql set search_path = public as $$
begin
  if (select family_id from wallets where id = new.wallet_id) is distinct from new.family_id then
    raise exception 'wallet_id bukan milik keluarga ini';
  end if;
  if new.to_wallet_id is not null
     and (select family_id from wallets where id = new.to_wallet_id) is distinct from new.family_id then
    raise exception 'to_wallet_id bukan milik keluarga ini';
  end if;
  if new.category_id is not null
     and (select family_id from categories where id = new.category_id) is distinct from new.family_id then
    raise exception 'category_id bukan milik keluarga ini';
  end if;
  if new.member_id is not null
     and (select family_id from members where id = new.member_id) is distinct from new.family_id then
    raise exception 'member_id bukan milik keluarga ini';
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger transactions_check_refs
before insert or update on public.transactions
for each row execute function public.check_transaction_refs();

create or replace function public.check_budget_refs()
returns trigger language plpgsql set search_path = public as $$
begin
  if (select family_id from categories where id = new.category_id) is distinct from new.family_id then
    raise exception 'category_id bukan milik keluarga ini';
  end if;
  return new;
end $$;

create trigger budgets_check_refs
before insert or update on public.budgets
for each row execute function public.check_budget_refs();

-- =========================================================
-- View: saldo dompet (RLS tabel dasar tetap berlaku)
-- =========================================================
create or replace view public.wallet_balances
with (security_invoker = true) as
select
  w.id as wallet_id,
  w.family_id,
  w.opening_balance + coalesce(sum(
    case
      when t.type = 'income'   and t.wallet_id    = w.id then  t.amount
      when t.type = 'expense'  and t.wallet_id    = w.id then -t.amount
      when t.type = 'transfer' and t.wallet_id    = w.id then -t.amount
      when t.type = 'transfer' and t.to_wallet_id = w.id then  t.amount
      else 0
    end), 0)::bigint as balance
from public.wallets w
left join public.transactions t
  on t.wallet_id = w.id or t.to_wallet_id = w.id
group by w.id;

-- =========================================================
-- RPC: buat keluarga, gabung keluarga, kode undangan baru
-- =========================================================
create or replace function public.create_family(p_family_name text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_family uuid;
begin
  if auth.uid() is null then raise exception 'Harus login'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then
    raise exception 'Anda sudah tergabung dalam keluarga';
  end if;

  insert into families (name) values (trim(p_family_name)) returning id into v_family;
  insert into members (family_id, user_id, display_name, role)
    values (v_family, auth.uid(), trim(p_display_name), 'owner');

  insert into wallets (family_id, name, type, icon, sort_order)
    values (v_family, 'Kas', 'cash', 'payments', 0);

  insert into categories (family_id, name, kind, icon, color, bucket, sort_order) values
    (v_family, 'Makan & Minum',      'expense', 'restaurant',         'food',      'kebutuhan', 1),
    (v_family, 'Belanja Rumah',      'expense', 'shopping_basket',    'shopping',  'kebutuhan', 2),
    (v_family, 'Transportasi',       'expense', 'directions_car',     'transport', 'kebutuhan', 3),
    (v_family, 'Tagihan & Utilitas', 'expense', 'receipt',            'bills',     'kebutuhan', 4),
    (v_family, 'Pendidikan Anak',    'expense', 'school',             'edu',       'kebutuhan', 5),
    (v_family, 'Kesehatan',          'expense', 'medical_services',   'health',    'kebutuhan', 6),
    (v_family, 'Hiburan',            'expense', 'movie',              'shopping',  'keinginan', 7),
    (v_family, 'Zakat & Sedekah',    'expense', 'volunteer_activism', 'health',    'kebutuhan', 8),
    (v_family, 'Lainnya',            'expense', 'more_horiz',         null,        'keinginan', 99),
    (v_family, 'Gaji',               'income',  'payments',           null,        null, 1),
    (v_family, 'Bonus',              'income',  'redeem',             null,        null, 2),
    (v_family, 'Usaha',              'income',  'storefront',         null,        null, 3),
    (v_family, 'Hasil Investasi',    'income',  'trending_up',        null,        null, 4),
    (v_family, 'Lainnya',            'income',  'more_horiz',         null,        null, 99);

  return v_family;
end $$;

create or replace function public.join_family(p_invite_code text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_family uuid;
begin
  if auth.uid() is null then raise exception 'Harus login'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then
    raise exception 'Anda sudah tergabung dalam keluarga';
  end if;

  select id into v_family from families where invite_code = upper(trim(p_invite_code));
  if v_family is null then raise exception 'Kode undangan tidak ditemukan'; end if;

  insert into members (family_id, user_id, display_name, role)
    values (v_family, auth.uid(), trim(p_display_name), 'member');
  return v_family;
end $$;

create or replace function public.regenerate_invite_code()
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(substr(encode(extensions.gen_random_bytes(6), 'hex'), 1, 8));
begin
  if not public.is_family_owner() then raise exception 'Hanya pemilik keluarga'; end if;
  update families set invite_code = v_code where id = public.my_family_id();
  return v_code;
end $$;

revoke execute on function public.create_family(text, text)  from public, anon;
revoke execute on function public.join_family(text, text)    from public, anon;
revoke execute on function public.regenerate_invite_code()   from public, anon;
grant  execute on function public.create_family(text, text)  to authenticated;
grant  execute on function public.join_family(text, text)    to authenticated;
grant  execute on function public.regenerate_invite_code()   to authenticated;

-- =========================================================
-- Row Level Security
-- =========================================================
alter table public.families     enable row level security;
alter table public.members      enable row level security;
alter table public.wallets      enable row level security;
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets      enable row level security;

-- families: lihat milik sendiri; ubah hanya pemilik; insert lewat RPC create_family
create policy families_select on public.families for select to authenticated
  using (id = public.my_family_id());
create policy families_update on public.families for update to authenticated
  using (id = public.my_family_id() and public.is_family_owner())
  with check (id = public.my_family_id());

-- members
create policy members_select on public.members for select to authenticated
  using (family_id = public.my_family_id());
create policy members_insert_owner on public.members for insert to authenticated
  with check (family_id = public.my_family_id() and public.is_family_owner() and user_id is null);
create policy members_update on public.members for update to authenticated
  using (family_id = public.my_family_id() and (user_id = auth.uid() or public.is_family_owner()))
  with check (family_id = public.my_family_id());
create policy members_delete_owner on public.members for delete to authenticated
  using (family_id = public.my_family_id() and public.is_family_owner() and user_id is distinct from auth.uid());

-- wallets, categories, budgets: anggota boleh baca/tambah/ubah; hapus hanya pemilik
create policy wallets_select on public.wallets for select to authenticated using (family_id = public.my_family_id());
create policy wallets_insert on public.wallets for insert to authenticated with check (family_id = public.my_family_id());
create policy wallets_update on public.wallets for update to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());
create policy wallets_delete on public.wallets for delete to authenticated
  using (family_id = public.my_family_id() and public.is_family_owner());

create policy categories_select on public.categories for select to authenticated using (family_id = public.my_family_id());
create policy categories_insert on public.categories for insert to authenticated with check (family_id = public.my_family_id());
create policy categories_update on public.categories for update to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());
create policy categories_delete on public.categories for delete to authenticated
  using (family_id = public.my_family_id() and public.is_family_owner());

create policy budgets_select on public.budgets for select to authenticated using (family_id = public.my_family_id());
create policy budgets_insert on public.budgets for insert to authenticated with check (family_id = public.my_family_id());
create policy budgets_update on public.budgets for update to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());
create policy budgets_delete on public.budgets for delete to authenticated using (family_id = public.my_family_id());

-- transactions: semua anggota baca & tambah; ubah/hapus = pembuat atau pemilik
create policy transactions_select on public.transactions for select to authenticated
  using (family_id = public.my_family_id());
create policy transactions_insert on public.transactions for insert to authenticated
  with check (family_id = public.my_family_id() and created_by = auth.uid());
create policy transactions_update on public.transactions for update to authenticated
  using (family_id = public.my_family_id() and (created_by = auth.uid() or public.is_family_owner()))
  with check (family_id = public.my_family_id());
create policy transactions_delete on public.transactions for delete to authenticated
  using (family_id = public.my_family_id() and (created_by = auth.uid() or public.is_family_owner()));

-- =========================================================
-- Storage: foto struk (bucket privat). Path: {family_id}/{uuid}.webp
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy receipts_select on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = public.my_family_id()::text);
create policy receipts_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = public.my_family_id()::text);
create policy receipts_delete on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = public.my_family_id()::text);
