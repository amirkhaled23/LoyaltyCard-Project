-- The shape the owner picked for their logo at the crop step.
alter table public.shops add column if not exists logo_shape text not null default 'rounded';
