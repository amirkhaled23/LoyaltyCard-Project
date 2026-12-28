-- Opening hours, shown on the customer card under the address. Free text: a
-- shop types its own line ("Sat–Thu 9:00–23:00") rather than a structured
-- schedule nobody asked for.
ALTER TABLE public.shops
  ADD COLUMN IF NOT EXISTS hours text;
