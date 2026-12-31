-- Native Apple Wallet registrations and pass state for Seal.
-- Enables .pkpass automatic updates and direct APNs push notifications
-- without Passlet. Service-role only (RLS enabled).

create table if not exists public.apple_wallet_registrations (
  id bigint generated always as identity primary key,
  device_library_id text not null,
  push_token text not null,
  pass_type_id text not null,
  serial_number text not null,
  member_id uuid references public.members(id) on delete cascade,
  shop_id uuid references public.shops(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (device_library_id, pass_type_id, serial_number)
);

create index if not exists apple_wallet_registrations_serial_idx
  on public.apple_wallet_registrations (serial_number);

create index if not exists apple_wallet_registrations_shop_idx
  on public.apple_wallet_registrations (shop_id);

create index if not exists apple_wallet_registrations_device_idx
  on public.apple_wallet_registrations (device_library_id, pass_type_id);

create table if not exists public.apple_wallet_pass_state (
  member_id uuid primary key references public.members(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  last_message text,
  last_message_at timestamptz,
  pass_updated_at timestamptz not null default now()
);

create index if not exists apple_wallet_pass_state_shop_updated_idx
  on public.apple_wallet_pass_state (shop_id, pass_updated_at desc);

alter table public.apple_wallet_registrations enable row level security;
alter table public.apple_wallet_pass_state enable row level security;

grant all on table public.apple_wallet_registrations to service_role;
grant usage, select on sequence public.apple_wallet_registrations_id_seq to service_role;
grant all on table public.apple_wallet_pass_state to service_role;
