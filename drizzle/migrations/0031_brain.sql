-- The Brain: one place for everything, on one path from fragments to unity.
--
-- One table on purpose. Ideas, decisions, links, notes and steps differ only
-- in how they are read, so `kind` says which, and the page groups them. Rings
-- and clusters are plain text: a cluster is born by naming it, not by filling
-- in a second table first.

create table if not exists public.brain_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- me | us | city | world, from the centre outward
  ring text not null,
  cluster text not null,
  -- idea | decision | step | link | note
  kind text not null default 'note',
  title text not null,
  body text,
  url text,
  -- order on the next-steps line; steps only
  position integer,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint brain_items_ring_known check (ring in ('me', 'us', 'city', 'world')),
  constraint brain_items_kind_known check (kind in ('idea', 'decision', 'step', 'link', 'note')),
  constraint brain_items_title_not_empty check (length(btrim(title)) > 0),
  constraint brain_items_cluster_not_empty check (length(btrim(cluster)) > 0)
);

create index if not exists brain_items_user_idx
  on public.brain_items (user_id, ring, created_at);

alter table public.brain_items enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'brain_items_select_own') then
    create policy brain_items_select_own on public.brain_items
      for select using (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'brain_items_insert_own') then
    create policy brain_items_insert_own on public.brain_items
      for insert with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'brain_items_update_own') then
    create policy brain_items_update_own on public.brain_items
      for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
  if not exists (select 1 from pg_policies where policyname = 'brain_items_delete_own') then
    create policy brain_items_delete_own on public.brain_items
      for delete using (auth.uid() = user_id);
  end if;
end $$;
