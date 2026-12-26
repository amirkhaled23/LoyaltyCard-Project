-- Migration: Add Passlet Apple Wallet columns to members
alter table public.members
  add column if not exists passlet_pass_id text,
  add column if not exists passlet_revision int;

-- Update card_state to expose whether an Apple Wallet pass already exists
drop function if exists public.card_state(text);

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
