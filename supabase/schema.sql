-- Stamp: Digital Loyalty Card for Egyptian Cafés
-- Run this in a fresh Supabase project SQL Editor.

create extension if not exists pgcrypto;

-- 1. Tables
create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  logo_url text,
  brand_color text not null default '#A8532A',
  reward_target int not null default 8 check (reward_target between 2 and 20),
  reward_label text not null default 'قهوة مجانية',
  staff_pin_hash text not null,
  google_issuer_id text,
  wallet_class_suffix text,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null,
  phone text not null,
  phone_last4 text generated always as (right(phone, 4)) stored,
  card_token text not null unique default replace(replace(encode(gen_random_bytes(12), 'base64'), '+', '-'), '/', '_'),
  stamps int not null default 0 check (stamps >= 0),
  lifetime_stamps int not null default 0,
  wallet_object_id text,
  passlet_pass_id text,
  passlet_revision int,
  last_visit_at timestamptz,
  created_at timestamptz not null default now(),
  unique (shop_id, phone)
);

create index if not exists idx_members_shop_last4 on public.members (shop_id, phone_last4);
create index if not exists idx_members_shop_last_visit on public.members (shop_id, last_visit_at);
create unique index if not exists idx_members_card_token on public.members (card_token);

create table if not exists public.stamp_events (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  kind text not null check (kind in ('stamp', 'redeem', 'adjust')),
  delta int not null,
  idempotency_key text not null unique,
  staff_label text,
  created_at timestamptz not null default now()
);

create index if not exists idx_stamp_events_member_created on public.stamp_events (member_id, created_at desc);

-- 2. Row Level Security
alter table public.shops enable row level security;
alter table public.members enable row level security;
alter table public.stamp_events enable row level security;

create policy "shops_owner_all"
  on public.shops
  for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "members_owner_all"
  on public.members
  for all
  using (
    exists (
      select 1 from public.shops s
      where s.id = members.shop_id and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.shops s
      where s.id = members.shop_id and s.owner_id = auth.uid()
    )
  );

create policy "stamp_events_owner_all"
  on public.stamp_events
  for all
  using (
    exists (
      select 1 from public.shops s
      where s.id = stamp_events.shop_id and s.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.shops s
      where s.id = stamp_events.shop_id and s.owner_id = auth.uid()
    )
  );

-- 3. Security Definer Functions (called only from server routes)

create or replace function public.apply_stamp(
  p_member_id uuid,
  p_key text,
  p_staff text default 'staff'
)
returns table (
  stamps int,
  reward_target int,
  reward_ready boolean,
  applied boolean,
  needs_confirm boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id uuid;
  v_stamps int;
  v_target int;
  v_last_stamp timestamptz;
  v_inserted uuid;
begin
  select m.shop_id, m.stamps, s.reward_target
    into v_shop_id, v_stamps, v_target
  from public.members m
  join public.shops s on s.id = m.shop_id
  where m.id = p_member_id
  for update of m;

  if not found then
    raise exception 'member_not_found';
  end if;

  -- Check idempotency key first
  if exists (select 1 from public.stamp_events e where e.idempotency_key = p_key) then
    return query select v_stamps, v_target, (v_stamps >= v_target), false, false;
    return;
  end if;

  -- Check 60-second double-stamp guard (unless staff explicitly confirmed with ':confirm' suffix)
  if right(p_key, 8) <> ':confirm' then
    select max(e.created_at)
      into v_last_stamp
    from public.stamp_events e
    where e.member_id = p_member_id and e.kind = 'stamp';

    if v_last_stamp is not null and v_last_stamp > now() - interval '60 seconds' then
      return query select v_stamps, v_target, (v_stamps >= v_target), false, true;
      return;
    end if;
  end if;

  insert into public.stamp_events (shop_id, member_id, kind, delta, idempotency_key, staff_label)
  values (v_shop_id, p_member_id, 'stamp', 1, p_key, p_staff)
  on conflict (idempotency_key) do nothing
  returning id into v_inserted;

  if v_inserted is null then
    return query select v_stamps, v_target, (v_stamps >= v_target), false, false;
    return;
  end if;

  update public.members
  set stamps = members.stamps + 1,
      lifetime_stamps = members.lifetime_stamps + 1,
      last_visit_at = now()
  where id = p_member_id
  returning members.stamps into v_stamps;

  return query select v_stamps, v_target, (v_stamps >= v_target), true, false;
end;
$$;

create or replace function public.redeem_reward(
  p_member_id uuid,
  p_key text
)
returns table (
  stamps int,
  applied boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id uuid;
  v_stamps int;
  v_target int;
  v_inserted uuid;
begin
  select m.shop_id, m.stamps, s.reward_target
    into v_shop_id, v_stamps, v_target
  from public.members m
  join public.shops s on s.id = m.shop_id
  where m.id = p_member_id
  for update of m;

  if not found then
    raise exception 'member_not_found';
  end if;

  if exists (select 1 from public.stamp_events e where e.idempotency_key = p_key) then
    return query select v_stamps, false;
    return;
  end if;

  if v_stamps < v_target then
    return query select v_stamps, false;
    return;
  end if;

  insert into public.stamp_events (shop_id, member_id, kind, delta, idempotency_key, staff_label)
  values (v_shop_id, p_member_id, 'redeem', -v_target, p_key, 'staff')
  on conflict (idempotency_key) do nothing
  returning id into v_inserted;

  if v_inserted is null then
    return query select v_stamps, false;
    return;
  end if;

  update public.members
  set stamps = members.stamps - v_target,
      last_visit_at = now()
  where id = p_member_id
  returning members.stamps into v_stamps;

  return query select v_stamps, true;
end;
$$;

create or replace function public.card_state(
  p_token text
)
returns table (
  shop_name text,
  brand_color text,
  logo_url text,
  member_name text,
  stamps int,
  reward_target int,
  reward_label text,
  created_at timestamptz,
  has_apple_pass boolean
)
language sql
security definer
set search_path = public
as $$
  select
    s.name as shop_name,
    s.brand_color,
    s.logo_url,
    m.name as member_name,
    m.stamps,
    s.reward_target,
    s.reward_label,
    m.created_at,
    (m.passlet_pass_id is not null) as has_apple_pass
  from public.members m
  join public.shops s on s.id = m.shop_id
  where m.card_token = p_token
  limit 1;
$$;

-- Enable Realtime on members for live card updates
alter publication supabase_realtime add table public.members;
