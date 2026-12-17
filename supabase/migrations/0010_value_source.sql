-- 0010: dasar nilai aset (mis. "Harga beli kembali Antam (Aneka Logam), 17 Des 2026").
-- Kosong = nilai diisi manual. Setiap perubahan nilai yang BUKAN dari set_holding_value
-- (beli/jual, ubah manual) otomatis mengosongkannya, supaya keterangan tidak pernah usang.

alter table public.investment_holdings
  add column value_source text check (value_source is null or char_length(value_source) between 1 and 80);

grant update (value_source) on public.investment_holdings to authenticated;

create or replace function public.clear_value_source()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.current_value is distinct from old.current_value
     and coalesce(current_setting('app.value_sync', true), '') <> 'on' then
    new.value_source := null;
  end if;
  return new;
end $$;

create trigger investment_holdings_clear_source
  before update on public.investment_holdings
  for each row execute function public.clear_value_source();

drop function public.set_holding_value(uuid, bigint, date);

-- Nilai terkini = valuasi dengan tanggal terbaru. Keterangan hanya berlaku bila tanggal ini yang terbaru.
create or replace function public.set_holding_value(
  p_holding_id uuid, p_value bigint, p_date date, p_source text default null
)
returns void language plpgsql security invoker set search_path = public as $$
begin
  perform 1 from investment_holdings where id = p_holding_id for update;
  if not found then raise exception 'Aset investasi tidak ditemukan'; end if;
  perform set_config('app.value_sync', 'on', true);
  insert into investment_valuations (family_id, holding_id, date, value)
  values (my_family_id(), p_holding_id, p_date, p_value)
  on conflict (holding_id, date) do update set value = excluded.value;
  update investment_holdings
     set current_value = (select value from investment_valuations
                          where holding_id = p_holding_id order by date desc limit 1),
         value_source = case
           when p_date >= (select max(date) from investment_valuations where holding_id = p_holding_id)
             then p_source else value_source end,
         value_updated_at = now()
   where id = p_holding_id;
  perform set_config('app.value_sync', 'off', true);
end $$;

revoke execute on function public.set_holding_value(uuid, bigint, date, text) from public, anon;
grant  execute on function public.set_holding_value(uuid, bigint, date, text) to authenticated;
