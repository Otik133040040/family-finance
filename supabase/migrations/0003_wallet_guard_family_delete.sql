-- 0003: guard_wallet_archive tidak boleh menghalangi penghapusan keluarga (cascade).
-- Saat baris families dihapus, FK on delete cascade menghapus dompetnya; aturan
-- "minimal satu dompet aktif" hanya berlaku selama keluarganya masih ada.
-- Aksi cascade FK berjalan setelah baris families terhapus, jadi keluarga sudah tidak terlihat di sini.

create or replace function public.guard_wallet_archive()
returns trigger language plpgsql set search_path = public as $$
declare
  v_balance bigint;
begin
  if tg_op = 'DELETE' and not exists (select 1 from families where id = old.family_id) then
    return old;
  end if;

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
