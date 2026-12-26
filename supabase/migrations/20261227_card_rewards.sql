-- Migration: reward ladder and stamp value on the customer card.
-- Additive only: two new columns, nothing dropped, nothing rewritten.
-- Safe to run more than once.

alter table public.shops
  add column if not exists stamp_value_egp numeric(10, 2),
  add column if not exists reward_tiers jsonb not null default '[]'::jsonb;

comment on column public.shops.stamp_value_egp is
  'Pounds one stamp is worth. Null means the card shows no money line.';

comment on column public.shops.reward_tiers is
  'Reward ladder, e.g. [{"at":4,"label":"25% off"},{"at":8,"label":"Free coffee"}]. Empty or a single entry means the card shows no ladder.';
