-- Come-back nudges: a shop can switch on a daily wallet message for members who
-- have not been in for a while, and see how many actually returned.
alter table public.shops add column if not exists comeback_enabled boolean not null default false;
alter table public.shops add column if not exists comeback_days integer not null default 21;
alter table public.shops add column if not exists comeback_message text;

alter table public.members add column if not exists comeback_nudged_at timestamptz;

comment on column public.shops.comeback_enabled is 'Send a wallet message to members who have not been in for comeback_days.';
comment on column public.shops.comeback_message is 'What that message says. Blank uses a built-in line.';
comment on column public.members.comeback_nudged_at is 'When we last nudged this member. A later visit means they came back.';

create index if not exists members_shop_nudge_idx
  on public.members (shop_id, comeback_nudged_at);
