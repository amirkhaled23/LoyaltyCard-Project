-- Migration: visit log (stamp / redeem / join / undo)
-- Safe to run more than once.

create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  kind text not null default 'stamp',
  staff_id uuid,
  staff_label text,
  created_at timestamptz not null default now()
);

alter table public.visits add column if not exists shop_id uuid references public.shops(id) on delete cascade;
alter table public.visits add column if not exists member_id uuid references public.members(id) on delete cascade;
alter table public.visits add column if not exists kind text;
alter table public.visits add column if not exists staff_id uuid;
alter table public.visits add column if not exists staff_label text;
alter table public.visits add column if not exists created_at timestamptz not null default now();

create index if not exists idx_visits_member_created on public.visits (member_id, created_at desc);
create index if not exists idx_visits_shop_created on public.visits (shop_id, created_at desc);

alter table public.visits enable row level security;

drop policy if exists "visits_owner_read" on public.visits;
create policy "visits_owner_read"
  on public.visits
  for select
  using (
    exists (
      select 1 from public.shops s
      where s.id = visits.shop_id and s.owner_id = auth.uid()
    )
  );
