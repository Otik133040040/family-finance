-- Dompet Keluarga — 0002 hardening (PRD v1.2 §2, §7, §7.1, §10)
-- Menutup celah peran & integritas data di level database. RLS + hak kolom adalah batas
-- keamanan utama: semua aturan di sini tetap berlaku walau Supabase dipanggil langsung
-- dari browser dengan publishable key.

-- =========================================================
-- 1. Hak kolom: client hanya boleh menulis kolom yang memang boleh diubah
-- =========================================================
-- members: anggota hanya mengubah display_name/avatar_color; role, user_id, family_id terkunci.
-- Insert oleh pemilik (anggota tanpa login) hanya boleh mengisi nama & warna; role default 'member'.
revoke insert, update on public.members from anon, authenticated;
grant insert (family_id, display_name, avatar_color) on public.members to authenticated;
grant update (display_name, avatar_color)            on public.members to authenticated;

-- families: pemilik hanya mengubah nama & alokasi; kode undangan lewat rpc regenerate_invite_code.
revoke insert, update on public.families from anon, authenticated;
grant update (name, allocation) on public.families to authenticated;

-- transactions: created_by, family_id, id, created_at, updated_at tidak bisa diubah setelah dibuat.
-- created_by terisi default auth.uid() (policy insert mewajibkan sama dengan auth.uid()).
revoke insert, update on public.transactions from anon, authenticated;
grant insert (family_id, type, amount, wallet_id, to_wallet_id, category_id, member_id,
              occurred_at, note, receipt_path) on public.transactions to authenticated;
grant update (type, amount, wallet_id, to_wallet_id, category_id, member_id,
              occurred_at, note, receipt_path) on public.transactions to authenticated;

-- Tepat satu pemilik per keluarga.
create unique index members_one_owner_per_family on public.members (family_id) where role = 'owner';

-- =========================================================
-- 2. Anggota yang punya transaksi tidak bisa dihapus
-- =========================================================
alter table public.transactions drop constraint transactions_member_id_fkey;
alter table public.transactions
  add constraint transactions_member_id_fkey
  foreign key (member_id) references public.members(id) on delete restrict;

-- =========================================================
-- 3. Batas nominal (aman di number JavaScript)
-- =========================================================
alter table public.transactions add constraint transactions_amount_max check (amount <= 999999999999);
alter table public.budgets      add constraint budgets_amount_max      check (amount <= 999999999999);
alter table public.wallets      add constraint wallets_opening_balance_range
  check (opening_balance between -999999999999 and 999999999999);

-- =========================================================
-- 4. Alokasi gaji, kategori
-- =========================================================
create or replace function public.is_valid_allocation(a jsonb)
returns boolean language plpgsql immutable set search_path = public as $$
declare
  v_keys  text[];
  v_total numeric := 0;
  v_value jsonb;
begin
  if a is null or jsonb_typeof(a) <> 'object' then return false; end if;
  select array_agg(k order by k) into v_keys from jsonb_object_keys(a) k;
  if v_keys is distinct from array['investasi', 'kebutuhan', 'keinginan', 'tabungan'] then
    return false;
  end if;
  for v_value in select value from jsonb_each(a) loop
    if jsonb_typeof(v_value) <> 'number' then return false; end if;
    if (v_value::text)::numeric <> trunc((v_value::text)::numeric)
       or (v_value::text)::numeric not between 0 and 100 then
      return false;
    end if;
    v_total := v_total + (v_value::text)::numeric;
  end loop;
  return v_total = 100;
end $$;

alter table public.families add constraint families_allocation_valid check (public.is_valid_allocation(allocation));

-- Bucket alokasi hanya untuk kategori pengeluaran; warna dari daftar design system.
alter table public.categories add constraint categories_bucket_expense_only check (kind = 'expense' or bucket is null);
alter table public.categories add constraint categories_color_valid
  check (color is null or color in ('food', 'transport', 'bills', 'edu', 'health', 'shopping'));

-- categories.kind tidak bisa diubah jika kategori sudah dipakai transaksi/anggaran.
create or replace function public.lock_category_kind()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.kind is distinct from old.kind
     and (exists (select 1 from transactions where category_id = old.id)
          or exists (select 1 from budgets where category_id = old.id)) then
    raise exception 'Jenis kategori tidak bisa diubah karena sudah dipakai';
  end if;
  return new;
end $$;

create trigger categories_lock_kind
before update of kind on public.categories
for each row execute function public.lock_category_kind();

-- =========================================================
-- 5. Validasi transaksi tambahan (§7.1)
-- =========================================================
create or replace function public.validate_transaction()
returns trigger language plpgsql set search_path = public as $$
declare
  v_kind public.category_kind;
begin
  -- Tanggal di masa depan tidak diperbolehkan (toleransi 5 menit untuk selisih jam).
  if new.occurred_at > now() + interval '5 minutes' then
    raise exception 'Tanggal transaksi tidak boleh di masa depan';
  end if;

  -- Kategori harus sejenis dengan transaksi (expense ↔ expense, income ↔ income).
  if new.category_id is not null then
    select kind into v_kind from categories where id = new.category_id;
    if v_kind::text is distinct from new.type::text then
      raise exception 'Kategori tidak cocok dengan jenis transaksi';
    end if;
  end if;

  -- Dompet/kategori terarsip tidak boleh dipilih untuk transaksi baru, atau saat diganti.
  -- Transaksi lama yang sudah memakai dompet/kategori terarsip tetap boleh diubah.
  if (tg_op = 'INSERT' or new.wallet_id is distinct from old.wallet_id)
     and exists (select 1 from wallets where id = new.wallet_id and is_archived) then
    raise exception 'Dompet sudah diarsipkan';
  end if;
  if new.to_wallet_id is not null
     and (tg_op = 'INSERT' or new.to_wallet_id is distinct from old.to_wallet_id)
     and exists (select 1 from wallets where id = new.to_wallet_id and is_archived) then
    raise exception 'Dompet tujuan sudah diarsipkan';
  end if;
  if new.category_id is not null
     and (tg_op = 'INSERT' or new.category_id is distinct from old.category_id)
     and exists (select 1 from categories where id = new.category_id and is_archived) then
    raise exception 'Kategori sudah diarsipkan';
  end if;

  return new;
end $$;

-- Nama diurutkan setelah transactions_check_refs (trigger berjalan menurut abjad).
create trigger transactions_validate
before insert or update on public.transactions
for each row execute function public.validate_transaction();

-- =========================================================
-- 6. Dompet & kategori khusus pemilik (PRD v1.2), penjaga arsip dompet
-- =========================================================
drop policy wallets_insert    on public.wallets;
drop policy wallets_update    on public.wallets;
drop policy categories_insert on public.categories;
drop policy categories_update on public.categories;

create policy wallets_insert on public.wallets for insert to authenticated
  with check (family_id = public.my_family_id() and public.is_family_owner());
create policy wallets_update on public.wallets for update to authenticated
  using (family_id = public.my_family_id() and public.is_family_owner())
  with check (family_id = public.my_family_id());
create policy categories_insert on public.categories for insert to authenticated
  with check (family_id = public.my_family_id() and public.is_family_owner());
create policy categories_update on public.categories for update to authenticated
  using (family_id = public.my_family_id() and public.is_family_owner())
  with check (family_id = public.my_family_id());

-- Arsip hanya jika saldo Rp0 dan masih ada dompet aktif lain; dompet aktif terakhir tidak bisa dihapus.
create or replace function public.guard_wallet_archive()
returns trigger language plpgsql set search_path = public as $$
declare
  v_balance bigint;
begin
  if tg_op = 'UPDATE' and new.is_archived and not old.is_archived then
    select balance into v_balance from wallet_balances where wallet_id = old.id;
    if coalesce(v_balance, 0) <> 0 then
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

create trigger wallets_guard_archive
before update of is_archived or delete on public.wallets
for each row execute function public.guard_wallet_archive();

-- =========================================================
-- 7. Pembatasan percobaan gabung keluarga (PRD §3)
-- =========================================================
create table public.join_attempts (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  success      boolean not null
);
create index join_attempts_user_time_idx on public.join_attempts (user_id, attempted_at);
alter table public.join_attempts enable row level security;  -- tanpa policy: tidak bisa diakses client
revoke all on public.join_attempts from anon, authenticated;

-- Kontrak baru: kode salah → mengembalikan NULL (bukan exception) supaya percobaan gagal
-- tetap tercatat. Server Action menerjemahkan NULL menjadi "Kode undangan tidak ditemukan".
create or replace function public.join_family(p_invite_code text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_family uuid;
begin
  if auth.uid() is null then raise exception 'Harus login'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then
    raise exception 'Anda sudah tergabung dalam keluarga';
  end if;

  delete from join_attempts where user_id = auth.uid() and attempted_at < now() - interval '1 day';
  if (select count(*) from join_attempts
      where user_id = auth.uid() and not success and attempted_at > now() - interval '1 hour') >= 10 then
    raise exception 'Terlalu banyak percobaan. Coba lagi dalam 1 jam';
  end if;

  select id into v_family from families where invite_code = upper(trim(p_invite_code));
  insert into join_attempts (user_id, success) values (auth.uid(), v_family is not null);
  if v_family is null then return null; end if;

  insert into members (family_id, user_id, display_name, role)
    values (v_family, auth.uid(), trim(p_display_name), 'member');
  return v_family;
end $$;

-- =========================================================
-- 8. Riwayat kekayaan bersih & total bulanan (zona Asia/Jakarta)
-- =========================================================
-- Bulan-bulan yang berakhir di p_end_month (default bulan berjalan WIB).
create or replace function public.month_range(p_months int, p_end_month date default null)
returns table (month date) language sql stable set search_path = public as $$
  select (date_trunc('month', coalesce(p_end_month::timestamp, now() at time zone 'Asia/Jakarta'))
          - make_interval(months => g))::date
  from generate_series(greatest(least(coalesce(p_months, 6), 120), 1) - 1, 0, -1) g
$$;

-- Kekayaan bersih di akhir tiap bulan: saldo awal semua dompet (termasuk terarsip)
-- + pemasukan − pengeluaran sampai akhir bulan WIB. Transfer saling meniadakan.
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
          ), 0))::bigint
  from public.month_range(p_months, p_end_month) m
  order by m.month
$$;

-- Pemasukan & pengeluaran per bulan (transfer tidak dihitung).
create or replace function public.monthly_totals(p_months int default 12, p_end_month date default null)
returns table (month date, income bigint, expense bigint)
language sql stable security invoker set search_path = public as $$
  select m.month,
         coalesce(sum(t.amount) filter (where t.type = 'income'), 0)::bigint,
         coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)::bigint
  from public.month_range(p_months, p_end_month) m
  left join transactions t
    on t.family_id = public.my_family_id()
   and t.occurred_at >= (m.month::timestamp at time zone 'Asia/Jakarta')
   and t.occurred_at <  ((m.month + interval '1 month')::timestamp at time zone 'Asia/Jakarta')
  group by m.month
  order by m.month
$$;

revoke execute on function public.month_range(int, date)      from public, anon;
revoke execute on function public.net_worth_series(int, date) from public, anon;
revoke execute on function public.monthly_totals(int, date)   from public, anon;
grant  execute on function public.month_range(int, date)      to authenticated;
grant  execute on function public.net_worth_series(int, date) to authenticated;
grant  execute on function public.monthly_totals(int, date)   to authenticated;
