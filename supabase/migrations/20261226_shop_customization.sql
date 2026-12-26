ALTER TABLE public.shops
  ADD COLUMN IF NOT EXISTS business_type text NOT NULL DEFAULT 'cafe',
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision,
  ADD COLUMN IF NOT EXISTS location_message text;
