-- 0006: target tabungan (PRD F10). Semua anggota keluarga boleh mengelola.

create table public.savings_goals (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 60),
  icon          text not null default 'savings',
  target_amount bigint not null check (target_amount > 0 and target_amount <= 999999999999),
  target_date   date not null,
  wallet_id     uuid references public.wallets(id) on delete set null,
  completed_at  timestamptz,
  created_at    timestamptz not null default now()
);
create index savings_goals_family_idx on public.savings_goals (family_id);

create table public.goal_contributions (
  id             uuid primary key default gen_random_uuid(),
  family_id      uuid not null references public.families(id) on delete cascade,
  goal_id        uuid not null references public.savings_goals(id) on delete cascade,
  amount         bigint not null check (amount > 0 and amount <= 999999999999),
  contributed_on date not null,
  member_id      uuid references public.members(id) on delete set null,
  transaction_id uuid references public.transactions(id) on delete set null,
  created_at     timestamptz not null default now()
);
create index goal_contributions_goal_idx on public.goal_contributions (goal_id, contributed_on);

create or replace function public.check_goal_refs()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.wallet_id is not null
     and (select family_id from wallets where id = new.wallet_id) is distinct from new.family_id then
    raise exception 'Dompet target tidak valid';
  end if;
  return new;
end $$;
create trigger goals_check_refs before insert or update on public.savings_goals
for each row execute function public.check_goal_refs();

create or replace function public.check_contribution_refs()
returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from savings_goals where id = new.goal_id and family_id = new.family_id) then
    raise exception 'Target tidak ditemukan';
  end if;
  if new.member_id is not null
     and (select family_id from members where id = new.member_id) is distinct from new.family_id then
    raise exception 'Anggota tidak valid';
  end if;
  return new;
end $$;
create trigger contributions_check_refs before insert on public.goal_contributions
for each row execute function public.check_contribution_refs();

alter table public.savings_goals      enable row level security;
alter table public.goal_contributions enable row level security;

create policy goals_all on public.savings_goals for all to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());
create policy contributions_all on public.goal_contributions for all to authenticated
  using (family_id = public.my_family_id()) with check (family_id = public.my_family_id());

revoke all on public.savings_goals, public.goal_contributions from anon;
revoke insert, update on public.savings_goals from authenticated;
grant insert (family_id, name, icon, target_amount, target_date, wallet_id) on public.savings_goals to authenticated;
grant update (name, icon, target_amount, target_date, wallet_id, completed_at) on public.savings_goals to authenticated;
-- Setoran tidak diubah; salah input = hapus lalu catat ulang.
revoke update on public.goal_contributions from authenticated;

-- Setoran. p_source_wallet diisi = sekalian mencatat transfer ke dompet target.
create or replace function public.add_contribution(
  p_goal_id uuid, p_amount bigint, p_date date, p_member_id uuid,
  p_source_wallet uuid, p_occurred_at timestamptz
)
returns void language plpgsql security invoker set search_path = public as $$
declare
  g     savings_goals;
  v_txn uuid;
begin
  select * into g from savings_goals where id = p_goal_id;
  if g.id is null then raise exception 'Target tidak ditemukan'; end if;
  if g.completed_at is not null then raise exception 'Target sudah ditandai selesai'; end if;

  if p_source_wallet is not null then
    if g.wallet_id is null then raise exception 'Target ini belum punya dompet tujuan'; end if;
    insert into transactions (family_id, type, amount, wallet_id, to_wallet_id, member_id, occurred_at, note)
    values (my_family_id(), 'transfer', p_amount, p_source_wallet, g.wallet_id, p_member_id, p_occurred_at,
            'Setoran ' || g.name)
    returning id into v_txn;
  end if;

  insert into goal_contributions (family_id, goal_id, amount, contributed_on, member_id, transaction_id)
  values (my_family_id(), g.id, p_amount, p_date, p_member_id, v_txn);
end $$;

revoke execute on function public.add_contribution(uuid, bigint, date, uuid, uuid, timestamptz) from public, anon;
grant  execute on function public.add_contribution(uuid, bigint, date, uuid, uuid, timestamptz) to authenticated;
