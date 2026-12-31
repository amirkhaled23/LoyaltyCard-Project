-- Optional customer birthday fields (month-day only, no birth year required)
-- for automatic Birthday Reward Wallet notifications.
ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS birthday_mmdd TEXT,
  ADD COLUMN IF NOT EXISTS birthday_sent_year INTEGER;

CREATE INDEX IF NOT EXISTS idx_members_shop_birthday
  ON public.members (shop_id, birthday_mmdd)
  WHERE birthday_mmdd IS NOT NULL;
