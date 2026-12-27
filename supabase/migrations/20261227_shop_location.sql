-- Where the shop is, and how close a member has to be to count as "near".
-- Used by the customer card today; the wallet pass will read the same columns
-- once the pass provider can carry a location.
alter table public.shops add column if not exists latitude double precision;
alter table public.shops add column if not exists longitude double precision;
alter table public.shops add column if not exists radius_meters integer not null default 200;

comment on column public.shops.latitude is 'Shop latitude, WGS84. Null means no location set.';
comment on column public.shops.longitude is 'Shop longitude, WGS84.';
comment on column public.shops.radius_meters is 'How near a member has to be, in metres, to count as at the shop.';
