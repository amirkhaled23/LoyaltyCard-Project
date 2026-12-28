-- Migration: the wallet card's own design, per shop.
-- Additive only, safe to run more than once.
--
-- The Apple Wallet card is built from the shop's row: its name, logo, reward and
-- these four columns. All four are nullable, and null means "use the default
-- worked out from the brand colour", so a shop that never opens the designer
-- still gets a correct card.

alter table public.shops
  add column if not exists wallet_bg_color text,
  add column if not exists wallet_fg_color text,
  add column if not exists wallet_label_color text,
  add column if not exists wallet_strip_url text;

comment on column public.shops.wallet_bg_color is
  'Apple Wallet card background. Null uses brand_color.';
comment on column public.shops.wallet_fg_color is
  'Apple Wallet card text colour. Null uses white or ink, whichever reads on the background.';
comment on column public.shops.wallet_label_color is
  'Apple Wallet field labels (STAMPS, PROGRESS, REWARD). Null is the text colour pulled 22% toward the background.';
comment on column public.shops.wallet_strip_url is
  'Uploaded strip image for the wallet card (375x144 ratio). Null draws the shop name on the background colour instead.';
