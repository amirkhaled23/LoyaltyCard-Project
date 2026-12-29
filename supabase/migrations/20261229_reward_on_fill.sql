-- Migration: a card never banks more than one reward's worth.
-- Safe to run more than once.
--
-- The owner's rule: a member's balance never runs past the shop's target, so
-- nobody ever sees 13 / 8. The reward itself is still handed over by staff and
-- redeemed with the redeem tap, exactly as it works today; nothing here marks a
-- reward as given.
--
-- apply_stamp() already refuses a stamp on a full card, so the cap needs no
-- change. What is new is somewhere to keep the rewards a member had already
-- collected before this rule: one ready reward per complete card, and the
-- remainder stays as their balance. 13 stamps of 8 becomes one ready reward and
-- 5 stamps. The redeem tap spends a ready reward first, then the card.

alter table public.members
  add column if not exists rewards_ready int not null default 0;

-- Stamps: one ready reward per complete card, remainder stays on the card.
update public.members m
set rewards_ready = coalesce(m.rewards_ready, 0)
                   + (coalesce(m.stamps, 0) / greatest(1, coalesce(s.reward_target, 8))),
    stamps = coalesce(m.stamps, 0) % greatest(1, coalesce(s.reward_target, 8))
from public.shops s
where s.id = m.shop_id
  and coalesce(m.stamps, 0) > greatest(1, coalesce(s.reward_target, 8));

-- Points: the same, against the points target.
update public.members m
set rewards_ready = coalesce(m.rewards_ready, 0)
                   + (coalesce(m.points, 0) / greatest(1, coalesce(s.points_target, 500))),
    points = coalesce(m.points, 0) % greatest(1, coalesce(s.points_target, 500))
from public.shops s
where s.id = m.shop_id
  and coalesce(m.points, 0) > greatest(1, coalesce(s.points_target, 500));

-- Check after running: no member is above its own target, and the members that
-- were over it now carry ready rewards instead.
--   select m.id, m.name, m.stamps, s.reward_target, m.points,
--          coalesce(s.points_target, 500) as points_target, m.rewards_ready
--   from public.members m join public.shops s on s.id = m.shop_id
--   where m.stamps > s.reward_target
--      or m.points > coalesce(s.points_target, 500)
--      or m.rewards_ready > 0;
