-- Menghapus keluarga (admin/cascade) tidak boleh diblokir aturan "minimal satu dompet aktif" (0003).
-- Aturan itu tetap berlaku untuk menghapus dompet aktif terakhir selama keluarganya masih ada.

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

insert into auth.users (id, email) values ('dddddddd-0000-0000-0000-000000000001', 'dedi@test.local');
select tests.login('dddddddd-0000-0000-0000-000000000001');
select set_config('test.fam', public.create_family('Keluarga D', 'Dedi')::text, true);
reset role;

select tests.throws(
  format('delete from public.wallets where family_id = %L', current_setting('test.fam')),
  'hapus dompet aktif terakhir saat keluarga masih ada'
);

delete from public.families where id = current_setting('test.fam')::uuid;
select tests.ok(
  not exists (select 1 from public.wallets where family_id = current_setting('test.fam')::uuid)
  and not exists (select 1 from public.members where family_id = current_setting('test.fam')::uuid),
  'hapus keluarga meng-cascade dompet & anggota'
);
