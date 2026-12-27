-- A shop may have its own Passlet template, so its passes can carry their own
-- location (and anything else template-level) without touching other shops.
-- Null means: use the shared template the app was configured with.
alter table public.shops add column if not exists passlet_template_id text;

comment on column public.shops.passlet_template_id is
  'Passlet template this shop issues passes from. Null uses PASSLET_TEMPLATE_ID.';
