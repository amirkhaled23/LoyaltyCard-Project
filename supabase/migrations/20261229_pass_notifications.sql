-- Wallet messages sent per pass, so Google's cap (three per pass per 24 hours)
-- is counted across restarts and instances instead of in process memory.
-- The app falls back to an in-memory count when this table is missing, so it
-- works before this runs; with it, the count is real.
create table if not exists public.pass_notifications (
  id bigint generated always as identity primary key,
  passlet_pass_id text not null,
  platform text not null default 'google',
  sent_at timestamptz not null default now()
);

create index if not exists pass_notifications_pass_time_idx
  on public.pass_notifications (passlet_pass_id, sent_at desc);

-- Service role only: no client ever reads or writes this.
alter table public.pass_notifications enable row level security;
