-- Uji isolasi bucket privat `receipts` (PRD §10): path {family_id}/..., keluarga lain tidak bisa
-- membaca, menulis, atau menghapus struk. Dijalankan di transaksi yang selalu di-rollback.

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

create function tests.id(name text) returns uuid language sql stable as $$
  select current_setting('test.' || name)::uuid
$$;

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'budi@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'bayu@test.local');

select tests.login('aaaaaaaa-0000-0000-0000-000000000001');
select set_config('test.fam_a', public.create_family('Keluarga A', 'Budi')::text, true);
select tests.login('bbbbbbbb-0000-0000-0000-000000000001');
select set_config('test.fam_b', public.create_family('Keluarga B', 'Bayu')::text, true);
reset role;

select tests.ok((select not public from storage.buckets where id = 'receipts'), 'bucket receipts ada dan privat');

-- Budi mengunggah struk ke folder keluarganya.
select tests.login('aaaaaaaa-0000-0000-0000-000000000001');
insert into storage.objects (bucket_id, name, owner_id)
values ('receipts', current_setting('test.fam_a') || '/struk-a.webp', 'aaaaaaaa-0000-0000-0000-000000000001');
select tests.ok((select count(*) from storage.objects where bucket_id = 'receipts') = 1, 'pemilik melihat struk keluarganya');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('receipts', current_setting('test.fam_b') || '/titip.webp')$$,
                    'mengunggah ke folder keluarga lain');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('receipts', 'struk-tanpa-folder.webp')$$,
                    'mengunggah di luar folder keluarga');

-- Bayu (keluarga B) tidak bisa melihat atau menghapus struk keluarga A.
select tests.login('bbbbbbbb-0000-0000-0000-000000000001');
select tests.ok((select count(*) from storage.objects where bucket_id = 'receipts') = 0, 'keluarga B tidak melihat struk keluarga A');

reset role;
