-- 0011: "Tanya AI". Kunci API milik keluarga disimpan terenkripsi oleh aplikasi (AES-256-GCM, rahasia
-- server di env), tidak pernah dalam bentuk asli. Hanya pemilik yang boleh mengisi/mengubah/menghapus;
-- anggota hanya melihat penyedia, tingkat model, 4 digit terakhir, dan batas harian.

create table public.family_ai_settings (
  family_id     uuid primary key references public.families(id) on delete cascade,
  provider      text not null check (provider in ('gemini', 'openai')),
  model_tier    text not null default 'hemat' check (model_tier in ('hemat', 'pintar')),
  -- Nama model sungguhan, dipilih aplikasi dari daftar model milik kunci itu (nama model cepat berubah).
  model_id      text not null check (char_length(model_id) between 1 and 100),
  encrypted_key text not null check (char_length(encrypted_key) between 1 and 2000),
  key_hint      text not null check (char_length(key_hint) between 1 and 8),
  -- Pertanyaan per hari per keluarga; kosong = tanpa batas (pilihan pemilik).
  daily_limit   integer default 30 check (daily_limit is null or daily_limit between 1 and 100000),
  updated_at    timestamptz not null default now()
);

create table public.ai_usage (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references public.families(id) on delete cascade,
  member_id  uuid references public.members(id) on delete set null,
  used_on    date not null default ((now() at time zone 'Asia/Jakarta')::date),
  created_at timestamptz not null default now()
);
create index ai_usage_family_day_idx on public.ai_usage (family_id, used_on);

alter table public.family_ai_settings enable row level security;
alter table public.ai_usage           enable row level security;

create policy ai_settings_select on public.family_ai_settings for select to authenticated
  using (family_id = public.my_family_id());
create policy ai_settings_insert on public.family_ai_settings for insert to authenticated
  with check (family_id = public.my_family_id() and public.is_family_owner());
create policy ai_settings_update on public.family_ai_settings for update to authenticated
  using (family_id = public.my_family_id() and public.is_family_owner())
  with check (family_id = public.my_family_id() and public.is_family_owner());
create policy ai_settings_delete on public.family_ai_settings for delete to authenticated
  using (family_id = public.my_family_id() and public.is_family_owner());
create policy ai_usage_select on public.ai_usage for select to authenticated
  using (family_id = public.my_family_id());

-- Hak kolom: kunci terenkripsi tidak bisa dibaca langsung lewat tabel; hanya fungsi di bawah yang
-- mengembalikannya (untuk dipakai server). Catatan pemakaian hanya ditulis oleh fungsi itu.
revoke all on public.family_ai_settings, public.ai_usage from anon, authenticated;
grant select (family_id, provider, model_tier, model_id, key_hint, daily_limit, updated_at)
  on public.family_ai_settings to authenticated;
grant insert (family_id, provider, model_tier, model_id, encrypted_key, key_hint, daily_limit)
  on public.family_ai_settings to authenticated;
grant update (provider, model_tier, model_id, encrypted_key, key_hint, daily_limit, updated_at)
  on public.family_ai_settings to authenticated;
grant delete on public.family_ai_settings to authenticated;
grant select on public.ai_usage to authenticated;

-- Satu pertanyaan: cek batas harian (hari WIB), catat pemakaian, kembalikan pengaturan untuk server.
-- Tanpa baris = AI belum diaktifkan. allowed=false = batas hari ini tercapai (tidak dicatat).
create or replace function public.ai_take_turn()
returns table (provider text, model_id text, encrypted_key text, daily_limit integer, used_today integer, allowed boolean)
language plpgsql security definer set search_path = public as $$
declare
  fid   uuid := my_family_id();
  s     public.family_ai_settings;
  today date := (now() at time zone 'Asia/Jakarta')::date;
  used  integer;
begin
  if fid is null then raise exception 'Belum masuk keluarga'; end if;
  -- Kunci baris pengaturan supaya dua pertanyaan bersamaan tidak melewati batas.
  select * into s from family_ai_settings where family_id = fid for update;
  if not found then return; end if;
  select count(*)::integer into used from ai_usage where family_id = fid and used_on = today;
  if s.daily_limit is not null and used >= s.daily_limit then
    return query select s.provider, s.model_id, s.encrypted_key, s.daily_limit, used, false;
    return;
  end if;
  insert into ai_usage (family_id, member_id, used_on)
  values (fid, (select id from members where user_id = auth.uid()), today);
  return query select s.provider, s.model_id, s.encrypted_key, s.daily_limit, used + 1, true;
end $$;

revoke execute on function public.ai_take_turn() from public, anon;
grant  execute on function public.ai_take_turn() to authenticated;

-- Untuk pemilik saja: kunci tersimpan dipakai server saat mengganti tingkat model atau menguji ulang
-- (tidak menghitung sebagai pertanyaan).
create or replace function public.ai_get_key()
returns table (provider text, encrypted_key text)
language plpgsql security definer set search_path = public as $$
begin
  if not is_family_owner() then raise exception 'Hanya pemilik keluarga yang bisa melakukan ini'; end if;
  return query select f.provider, f.encrypted_key from family_ai_settings f where f.family_id = my_family_id();
end $$;

revoke execute on function public.ai_get_key() from public, anon;
grant  execute on function public.ai_get_key() to authenticated;
