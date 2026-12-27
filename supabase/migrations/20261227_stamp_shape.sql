-- One stamp shape for the whole shop: the drawing that fills every circle on
-- the customer card, the reward ladder and the staff screen. Optional: without
-- this column the app draws its default shape and saves everything else.

alter table public.shops add column if not exists stamp_shape text not null default 'star';

-- A shape id from the app's library (cup, tea, cake, pizza, burger, sandwich,
-- scissors, razor, flower, star, heart, crown, gift, sparkle).
alter table public.shops drop constraint if exists shops_stamp_shape_check;
alter table public.shops
  add constraint shops_stamp_shape_check
  check (stamp_shape ~ '^[a-z]{3,16}$');
