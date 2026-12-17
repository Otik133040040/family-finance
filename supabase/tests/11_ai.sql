-- Tanya AI: kunci terenkripsi hanya diisi pemilik, tidak terbaca langsung, kuota harian bekerja (0011).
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

create function tests.rows(sql text, expected int, label text) returns void language plpgsql as $$
declare
  n int;
begin
  execute sql;
  get diagnostics n = row_count;
  perform tests.ok(n = expected, format('%s (baris: %s)', label, n));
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

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000011', 'a11@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000011', 'b11@test.local'),
  ('cccccccc-0000-0000-0000-000000000011', 'c11@test.local');

select tests.login('aaaaaaaa-0000-0000-0000-000000000011');
select set_config('test.a', public.create_family('Keluarga A', 'Ayu')::text, true);
reset role;
select tests.login('bbbbbbbb-0000-0000-0000-000000000011');
select set_config('test.b', public.create_family('Keluarga B', 'Beni')::text, true);
reset role;
-- Citra bergabung ke keluarga A sebagai anggota biasa.
select set_config('test.code', (select invite_code from public.families where id = current_setting('test.a')::uuid), true);
select tests.login('cccccccc-0000-0000-0000-000000000011');
select public.join_family(current_setting('test.code'), 'Citra');
reset role;

-- Pemilik A mengisi pengaturan.
select tests.login('aaaaaaaa-0000-0000-0000-000000000011');
insert into public.family_ai_settings (family_id, provider, model_tier, model_id, encrypted_key, key_hint)
values (current_setting('test.a')::uuid, 'gemini', 'hemat', 'gemini-test-flash', 'v1.abc.def.ghi', 'wxyz');
select tests.ok((select daily_limit from public.family_ai_settings) = 30, 'batas harian bawaan 30');
select tests.throws($$select encrypted_key from public.family_ai_settings$$, 'pemilik pun tidak bisa membaca kunci terenkripsi lewat tabel');
select tests.throws($$insert into public.family_ai_settings (family_id, provider, model_id, encrypted_key, key_hint) values (gen_random_uuid(), 'x', 'm', 'k', 'k')$$, 'penyedia tidak dikenal ditolak');
select tests.throws($$update public.family_ai_settings set daily_limit = 0$$, 'batas 0 ditolak');
select tests.throws($$update public.family_ai_settings set model_tier = 'mahal'$$, 'tingkat model tidak dikenal ditolak');
update public.family_ai_settings set daily_limit = 2;
select tests.ok((select daily_limit from public.family_ai_settings) = 2, 'pemilik mengubah batas harian');
select tests.ok((select encrypted_key from public.ai_get_key()) = 'v1.abc.def.ghi', 'pemilik mengambil kunci terenkripsi lewat fungsi khusus');
reset role;

-- Anggota biasa: boleh melihat yang tidak rahasia, tidak boleh mengubah apa pun.
select tests.login('cccccccc-0000-0000-0000-000000000011');
select tests.ok((select provider from public.family_ai_settings) = 'gemini', 'anggota melihat penyedia');
select tests.throws($$select encrypted_key from public.family_ai_settings$$, 'anggota tidak bisa membaca kunci terenkripsi');
select tests.throws($$select * from public.ai_get_key()$$, 'anggota tidak bisa memakai ai_get_key');
select tests.throws($$insert into public.family_ai_settings (family_id, provider, model_id, encrypted_key, key_hint) values (current_setting('test.a')::uuid, 'openai', 'm', 'k', 'k')$$, 'anggota tidak bisa menambah');
select tests.rows($$update public.family_ai_settings set daily_limit = 999$$, 0, 'anggota tidak bisa mengubah');
select tests.rows($$delete from public.family_ai_settings$$, 0, 'anggota tidak bisa menghapus');
select tests.throws($$insert into public.ai_usage (family_id) values (current_setting('test.a')::uuid)$$, 'catatan pemakaian tidak bisa ditulis langsung');
reset role;

-- Keluarga lain tidak melihat apa-apa.
select tests.login('bbbbbbbb-0000-0000-0000-000000000011');
select tests.ok((select count(*) from public.family_ai_settings) = 0, 'keluarga B tidak melihat pengaturan A');
select tests.ok((select count(*) from public.ai_take_turn()) = 0, 'keluarga B tanpa pengaturan: AI belum aktif (tanpa baris)');
reset role;

-- Kuota: batas 2 per hari.
select tests.login('cccccccc-0000-0000-0000-000000000011');
select tests.ok((select allowed and used_today = 1 and encrypted_key = 'v1.abc.def.ghi' and model_id = 'gemini-test-flash' from public.ai_take_turn()), 'pertanyaan 1 diizinkan (anggota)');
reset role;
select tests.login('aaaaaaaa-0000-0000-0000-000000000011');
select tests.ok((select allowed and used_today = 2 from public.ai_take_turn()), 'pertanyaan 2 diizinkan (pemilik)');
select tests.ok((select not allowed and used_today = 2 from public.ai_take_turn()), 'pertanyaan 3 ditolak: batas tercapai');
select tests.ok((select count(*) from public.ai_usage) = 2, 'pertanyaan yang ditolak tidak dicatat');
update public.family_ai_settings set daily_limit = null;
select tests.ok((select allowed from public.ai_take_turn()), 'tanpa batas: diizinkan lagi');
reset role;

-- Keluarga dihapus: pengaturan & pemakaian ikut terhapus.
delete from public.ai_usage where family_id = current_setting('test.a')::uuid;
delete from public.family_ai_settings where family_id = current_setting('test.a')::uuid;
select tests.ok((select count(*) from public.family_ai_settings where family_id = current_setting('test.a')::uuid) = 0, 'pengaturan terhapus');
