-- Migration: let a shop write the customer card's message itself.
-- Additive only: one jsonb column with a default, safe to run more than once.

alter table public.shops
  add column if not exists card_messages jsonb not null default '{}'::jsonb;

comment on column public.shops.card_messages is
  'Shop-written card lines: {"collecting":["..."],"ready":["..."],"used":["..."]}. Empty or missing falls back to the built-in pools.';
