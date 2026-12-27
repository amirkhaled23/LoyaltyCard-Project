-- Migration: index what the dashboard lists and the Numbers page filter on.
-- Additive only, safe to run more than once.
--
-- stamp_events was indexed by member, never by shop, so every range query on
-- the Numbers page scanned the whole table.

create index if not exists idx_stamp_events_shop_created
  on public.stamp_events (shop_id, created_at desc);

create index if not exists idx_members_shop_created
  on public.members (shop_id, created_at desc);
