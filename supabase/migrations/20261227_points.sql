-- Spend-based points, next to stamps. The shop picks the programme; when it
-- picks both, each member joins whichever card they want.
alter table public.shops add column if not exists loyalty_mode text not null default 'stamps';
alter table public.shops add column if not exists egp_per_point numeric not null default 10;
alter table public.shops add column if not exists points_target integer not null default 500;

alter table public.members add column if not exists program text not null default 'stamps';
alter table public.members add column if not exists points integer not null default 0;

comment on column public.shops.loyalty_mode is 'stamps, points, or both.';
comment on column public.shops.egp_per_point is 'Pounds a member must spend to earn one point.';
comment on column public.shops.points_target is 'Points needed for the reward on a points card.';
comment on column public.members.program is 'Which card this member joined: stamps or points.';
