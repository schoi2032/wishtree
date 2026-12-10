-- Wishtree: paste this entire file into Supabase > SQL Editor > New query > Run.
-- No accounts, trees, wishes, or sample data are created.
begin;

create table if not exists public.wishtree_trees (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 50),
  description text not null default '' check (char_length(description) <= 180),
  theme text not null default 'evergreen' check (theme in ('evergreen', 'frost', 'rose')),
  created_at timestamptz not null default now()
);

create table if not exists public.wishtree_ornaments (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.wishtree_trees(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null check (char_length(btrim(sender_name)) between 1 and 40),
  ornament text not null check (ornament in ('⭐', '❤️', '🎁', '🔔', '❄️', '🎀', '🍊', '🕊️')),
  created_at timestamptz not null default now(),
  unique (tree_id, sender_id)
);

create table if not exists public.wishtree_messages (
  ornament_id uuid primary key references public.wishtree_ornaments(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500)
);

create index if not exists wishtree_ornaments_tree_idx on public.wishtree_ornaments(tree_id);
create index if not exists wishtree_ornaments_sender_idx on public.wishtree_ornaments(sender_id);

alter table public.wishtree_trees enable row level security;
alter table public.wishtree_ornaments enable row level security;
alter table public.wishtree_messages enable row level security;

revoke all on public.wishtree_trees, public.wishtree_ornaments, public.wishtree_messages from anon, authenticated;
grant select, insert on public.wishtree_trees to authenticated;
grant select, insert, delete on public.wishtree_ornaments to authenticated;
grant select, insert on public.wishtree_messages to authenticated;

drop policy if exists "wishtree_read_trees" on public.wishtree_trees;
create policy "wishtree_read_trees" on public.wishtree_trees for select to authenticated using (true);
drop policy if exists "wishtree_plant_own_tree" on public.wishtree_trees;
create policy "wishtree_plant_own_tree" on public.wishtree_trees for insert to authenticated with check ((select auth.uid()) = owner_id);

drop policy if exists "wishtree_read_ornaments" on public.wishtree_ornaments;
create policy "wishtree_read_ornaments" on public.wishtree_ornaments for select to authenticated using (true);
drop policy if exists "wishtree_send_ornament" on public.wishtree_ornaments;
create policy "wishtree_send_ornament" on public.wishtree_ornaments for insert to authenticated with check (
  sender_id = (select auth.uid()) and exists (
    select 1 from public.wishtree_trees t where t.id = tree_id and t.owner_id <> (select auth.uid())
  )
);
drop policy if exists "wishtree_remove_ornament" on public.wishtree_ornaments;
create policy "wishtree_remove_ornament" on public.wishtree_ornaments for delete to authenticated using (
  sender_id = (select auth.uid()) or exists (
    select 1 from public.wishtree_trees t where t.id = tree_id and t.owner_id = (select auth.uid())
  )
);

drop policy if exists "wishtree_private_messages" on public.wishtree_messages;
create policy "wishtree_private_messages" on public.wishtree_messages for select to authenticated using (
  exists (
    select 1 from public.wishtree_ornaments o join public.wishtree_trees t on t.id = o.tree_id
    where o.id = ornament_id and (o.sender_id = (select auth.uid()) or t.owner_id = (select auth.uid()))
  )
);
drop policy if exists "wishtree_write_message" on public.wishtree_messages;
create policy "wishtree_write_message" on public.wishtree_messages for insert to authenticated with check (
  exists (select 1 from public.wishtree_ornaments o where o.id = ornament_id and o.sender_id = (select auth.uid()))
);

create or replace function public.wishtree_send_wish(
  target_tree uuid, signed_name text, chosen_ornament text, wish_body text
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare new_ornament uuid;
begin
  if auth.uid() is null then raise exception 'Please log in to leave a wish.'; end if;
  if exists (select 1 from public.wishtree_ornaments where tree_id = target_tree and sender_id = auth.uid()) then
    raise exception 'You already left a wish on this tree. Remove your earlier wish to send a new one.';
  end if;
  insert into public.wishtree_ornaments (tree_id, sender_id, sender_name, ornament)
  values (target_tree, auth.uid(), btrim(signed_name), chosen_ornament) returning id into new_ornament;
  insert into public.wishtree_messages (ornament_id, body) values (new_ornament, btrim(wish_body));
  return new_ornament;
end;
$$;
revoke all on function public.wishtree_send_wish(uuid, text, text, text) from public, anon;
grant execute on function public.wishtree_send_wish(uuid, text, text, text) to authenticated;

commit;
