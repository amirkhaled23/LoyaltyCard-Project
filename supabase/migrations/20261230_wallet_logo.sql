-- Optional dedicated circular logo for Google Wallet passes.
-- Additive only, safe to run more than once.
alter table public.shops
  add column if not exists wallet_logo_url text;

comment on column public.shops.wallet_logo_url is
  'Optional circular logo override for Google Wallet passes. Null uses logo_url auto-fitted inside Google Wallet circle safe zone.';
